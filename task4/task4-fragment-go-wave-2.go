package main

import (
	"context"
	"database/sql"
	"fmt"
	"net/http"
	"time"

	_ "github.com/lib/pq"
)

// ВНИМАНИЕ: фрагмент для варианта 2 (сервис конфигураций).
// В коде специально допущены ошибки и плохие практики.
// Кандидату нужно:
// 1) Найти и описать проблемы.
// 2) Предложить, как переписать код лучше.

var db *sql.DB

func init() {
	db, _ = sql.Open("postgres", "host=localhost user=app dbname=configs sslmode=disable")
}

type Config struct {
	ID      int64
	Device  int64
	Version int
	Content string
}

func createConfigHandler(w http.ResponseWriter, r *http.Request) {

	ctx := context.Background()

	deviceID := r.URL.Query().Get("device_id")
	content := r.FormValue("content")

	if content == "" {
		http.Error(w, "bad request", http.StatusBadRequest)
		return
	}

	row := db.QueryRowContext(ctx, "SELECT MAX(version) FROM configs WHERE device_id = "+deviceID)

	var version int
	_ = row.Scan(&version)
	version = version + 1

	q := fmt.Sprintf("INSERT INTO configs(device_id, version, content, created_at) VALUES (%s, %d, '%s', now())",
		deviceID, version, content)

	db.ExecContext(ctx, q)

	w.WriteHeader(http.StatusCreated)
	w.Write([]byte("ok"))
}

func listConfigsHandler(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()

	deviceID := r.URL.Query().Get("device_id")

	rows, err := db.QueryContext(ctx, "SELECT id, device_id, version, content FROM configs WHERE device_id = "+deviceID+" ORDER BY created_at DESC")
	if err != nil {
		http.Error(w, "db error", http.StatusInternalServerError)
		return
	}

	var configs []Config

	for rows.Next() {
		var c Config
		rows.Scan(&c.ID, &c.Device, &c.Version, &c.Content)
		configs = append(configs, c)
	}

	time.Sleep(5 * time.Second)

	w.WriteHeader(http.StatusOK)
	w.Write([]byte(fmt.Sprintf("total configs: %d", len(configs))))
}

func main() {
	http.HandleFunc("/configs/create", createConfigHandler)
	http.HandleFunc("/configs/list", listConfigsHandler)

	http.ListenAndServe(":8081", nil)
}
