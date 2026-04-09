// Фрагмент для варианта 2 (панель конфигураций).
// В коде намеренно есть ошибки и неудачные решения.
// Кандидату нужно:
// 1) Найти и описать проблемы.
// 2) Предложить улучшенный вариант.

type Device = {
  id: number
  hostname: string
}

type Config = {
  id: number
  deviceId: number
  version: number
  content: string
}

let currentDevice: Device | null = null
let configs: Config[] = []

async function fetchConfigs(deviceId: number) {
  const res = await fetch('/api/configs?device_id=' + deviceId)
  return (await res.json()) as Config[]
}

export async function loadDeviceConfigs(device: Device) {
  currentDevice = device

  const list = await fetchConfigs(device.id)
  configs = list

  const container = document.getElementById('configs')
  if (!container) {
    return
  }

  container.innerHTML = ''

  for (let i = 0; i < configs.length; i++) {
    const c = configs[i]
    const el = document.createElement('div')
    el.innerText = 'v' + c.version + ': ' + c.content

    el.onclick = async function () {
      await markConfigApplied(c.id)
      alert('Applied ' + c.id)
    }

    container.appendChild(el)
  }
}

async function markConfigApplied(id: number) {
  await fetch('/api/configs/' + id + '/apply')
}

document.querySelectorAll('.device-item').forEach((node) => {
  const el = node as HTMLDivElement
  const id = Number(el.dataset.id)
  const hostname = el.dataset.hostname || ''

  el.onclick = () => {
    loadDeviceConfigs({ id, hostname })
  }
})

