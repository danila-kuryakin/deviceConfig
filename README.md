Запуск через Docker контейнер
1) git clone https://github.com/danila-kuryakin/deviceConfig.git
2) cd deviceConfig
3) docker compose up --build
4) В браузере открыть http://localhost:8080

Оставил в проекте .env.example файл и жестко задал константы в docker-compose для демонстрации.

Задание 3.

- список устройств с количеством конфигураций и датой последней конфигурации.

```SQL
SELECT
    d.id,
    d.hostname,
    d.ip,
    d.location,
    d.is_active,
    d.created_at,
    COUNT(c.id) AS configs_count,
    MAX(c.created_at) AS last_config_at
FROM devices d
LEFT JOIN configs c ON c.device_id = d.id
GROUP BY d.id
ORDER BY d.id;
```

- список устройств, у которых нет ни одной применённой конфигурации.

```SQL
SELECT *
FROM devices d
WHERE NOT EXISTS (
    SELECT 1
    FROM configs c
    WHERE c.device_id = d.id
      AND c.applied_at IS NOT NULL
);
```

Задание 4.

Код с исправлениями находится в папке `task4` с префиксом `*-corrected.*`

Часть связанная с typescript

1.1. Требуется обработка ошибок

Нет обработки ошибок fetch

```typescript
const res = await fetch(...)
return (await res.json()) as Config[]
```
Нет обработки ошибок в onclick
```typescript
el.onclick = async function () {
  await markConfigApplied(c.id)
  alert('Applied ' + c.id)
}
```

fetchConfigs и markConfigApplied не проверяют res.ok. При 500/404 код упадёт на res.json() или будет молча игнорировать ошибку.

1.2. Используется глобальные переменные

```typescript
let currentDevice: Device | null = null
let configs: Config[] = []
```
Переменные должны быть внутри классов, функций или быть константами.

1.3. Нет проверки не NaN в dataset.id
```typescript
const id = Number(el.dataset.id)
```
исправление
```typescript
const id = Number(el.dataset.id)
if (Number.isNaN(id)) return
```

Если dataset.id отсутствует, то будет ссылаться на NaN

1.4 Отсутствие отмены запросов (AbortController)

При переключении устройства старые запросы продолжают выполняться.

```typescript
async function fetchConfigs(deviceId: number, signal?: AbortSignal): Promise<Config[]> {
  const res = await fetch(`/api/configs?device_id=${deviceId}`, { signal })

  if (!res.ok) {
    throw new Error(`Failed to fetch configs: ${res.status}`)
  }

  return await res.json()
}

export async function loadDeviceConfigs(device: Device) {
  currentDevice = device

  // отменяем предыдущий запрос
  abortController?.abort()
  abortController = new AbortController()

  try {
    const list = await fetchConfigs(device.id, abortController.signal)

    // защита от race condition
    if (currentDevice?.id !== device.id) {
      return
    }

    const container = document.getElementById('configs')
    if (!container) return

    container.innerHTML = ''

    for (const c of list) {
      const el = document.createElement('div')
      el.innerText = `v${c.version}: ${c.content}`

      el.onclick = async () => {
        try {
          await markConfigApplied(c.id)
          alert(`Applied ${c.id}`)
        } catch (err) {
          console.error(err)
          alert('Failed to apply config')
        }
      }

      container.appendChild(el)
    }
  } catch (err: any) {
    if (err.name === 'AbortError') return

    console.error(err)
    alert('Failed to load configs')
  }
}
```

Дальше будет часть связанная с Go

2.1. Игнорирование ошибки при sql.Open

```go
db, _ = sql.Open(...)
```

исправление

```go
var err error
db, err = sql.Open("postgres", "host=localhost user=app dbname=configs sslmode=disable")
if err != nil {
	log.Fatalf("db open error: %v", err)
}

if err = db.Ping(); err != nil {
	log.Fatalf("db ping error: %v", err)
}
```

2.2. SQL injection
```go
"SELECT MAX(version) FROM configs WHERE device_id = " + deviceID
```

и

```go
fmt.Sprintf("INSERT INTO ... '%s'", content)
```

Пользователь может передать `device_id=1;DROP TABLE configs` что бы удалить БД

2.3. Годка данных

```SQL
SELECT MAX(version)
version + 1
INSERT
```

version должна автоинкрементироваться

2.4. Нужно обработать ошибки
Игнорируются ошибки Scan
```go
_ = row.Scan(&version)
```

Игнорируется ошибка Exec

```go
db.ExecContext(ctx, q)
```

2.5. Нет закрытия по завершению. rows.Close() не вызывается

```go
rows, err := db.QueryContext(...)
```

Нужно добавить

```go
defer rows.Close()
```

2.6. Нет проверки rows.Err()

После цикла:

```go
if err := rows.Err(); err != nil {
	http.Error(w, "rows error", http.StatusInternalServerError)
	return
}
```

2.7. Блокировка time.Sleep

```go
time.Sleep(5 * time.Second)
```

Блокирует worker HTTP сервера. Лучше так

```go
ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
defer cancel()
```

2.8. Не обрабатывается серверная ошибка

```go
if err := http.ListenAndServe(":8081", nil); err != nil {
    log.Println(fmt.Sprintf("Server error: %v", err))
}
```

вместо 

```go
http.ListenAndServe(":8081", nil)
```

Ошибка игнорируется.

2.9. Нет Content-Type


```go
w.Header().Set("Content-Type", "application/json")
if err := json.NewEncoder(w).Encode(configs); err != nil {
    return
}
```

вместо 

```go
w.WriteHeader(http.StatusOK)
w.Write([]byte(fmt.Sprintf("total configs: %d", len(configs))))
```
