package main

import (
	"context"
	"database/sql"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"strconv"
	"time"

	_ "github.com/lib/pq"
)

var db *sql.DB

// Добавлена обработка ошибок и пинг
func init() {
	var err error
	db, err = sql.Open("postgres", "host=localhost user=app dbname=configs sslmode=disable")
	if err != nil {
		log.Fatalf("db open error: %v", err)
	}

	if err = db.Ping(); err != nil {
		log.Fatalf("db ping error: %v", err)
	}
}

// для rest сообщений лучше используется `json:"id"` поля для преобразования ID -> id
type Config struct {
	ID      int64  `json:"id"`
	Device  int64  `json:"device"`
	Version int    `json:"version"`
	Content string `json:"content"`
}

func createConfigHandler(w http.ResponseWriter, r *http.Request) {
	// Лучше использовать Context из http.Request
	ctx := r.Context()

	// я бы использовал в uuid вместо строки или int64
	deviceIDStr := r.URL.Query().Get("device_id")
	deviceID, err := strconv.ParseInt(deviceIDStr, 10, 64)
	if err != nil {
		http.Error(w, "invalid device_id", http.StatusBadRequest)
		return
	}

	content := r.FormValue("content")
	if content == "" {
		http.Error(w, "bad request", http.StatusBadRequest)
		return
	}

	var version int

	// вместо COALESCE(MAX(version),0)+1 должен быть SERIAL тип в таблице БД с автоинкрементом
	err = db.QueryRowContext(
		ctx,
		`SELECT COALESCE(MAX(version),0)+1 FROM configs WHERE device_id = $1`,
		deviceID,
	).Scan(&version)

	if err != nil {
		http.Error(w, "db error", http.StatusInternalServerError)
		return
	}

	// INSERT INTO configs(device_id, version, content, created_at) VALUES (%s, %d, '%s', now()) - не лучшая практика
	// нет проверки ошибки
	_, err = db.ExecContext(
		ctx,
		`INSERT INTO configs(device_id, version, content, created_at)
		 VALUES ($1, $2, $3, now())`,
		deviceID,
		version,
		content,
	)

	if err != nil {
		http.Error(w, "ExecContext error", http.StatusInternalServerError)
		return
	}

	// проверка на ошибки
	w.WriteHeader(http.StatusCreated)
	_, err = w.Write([]byte("ok"))
	if err != nil {
		http.Error(w, "WriteHeader error", http.StatusInternalServerError)
		return
	}
}

func listConfigsHandler(w http.ResponseWriter, r *http.Request) {
	// time.Sleep(5 * time.Second) - блокировка потока
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	// я бы использовал в uuid вместо строки или int64
	deviceIDStr := r.URL.Query().Get("device_id")
	deviceID, err := strconv.ParseInt(deviceIDStr, 10, 64)
	if err != nil {
		http.Error(w, "invalid device_id", http.StatusBadRequest)
		return
	}

	// так можно за инжектить ненужные команда в БД device_id = "+deviceID+" ORDER BY created_at DESC"
	rows, err := db.QueryContext(
		ctx,
		`SELECT id, device_id, version, content
		 FROM configs
		 WHERE device_id = $1
		 ORDER BY created_at DESC`,
		deviceID,
	)

	if err != nil {
		http.Error(w, "db error", http.StatusInternalServerError)
		return
	}
	defer func(rows *sql.Rows) {
		err := rows.Close()
		if err != nil {
			log.Printf("Close rows error: %v", err)
			return
		}
	}(rows)

	var configs []Config

	for rows.Next() {
		var c Config
		//проверка на ошибку
		if err := rows.Scan(&c.ID, &c.Device, &c.Version, &c.Content); err != nil {
			http.Error(w, "scan error", http.StatusInternalServerError)
			return
		}
		configs = append(configs, c)
	}

	if err := rows.Err(); err != nil {
		http.Error(w, "rows error", http.StatusInternalServerError)
		return
	}

	// кодировка структуры в формате json через штатную библиотеку
	w.Header().Set("Content-Type", "application/json")
	if err := json.NewEncoder(w).Encode(configs); err != nil {
		return
	}
}

func main() {
	http.HandleFunc("/configs/create", createConfigHandler)
	http.HandleFunc("/configs/list", listConfigsHandler)

	//
	if err := http.ListenAndServe(":8081", nil); err != nil {
		log.Println(fmt.Sprintf("Server error: %v", err))
	}
}
