package main

import (
	"context"
	"database/sql"
	"encoding/json"
	"log"
	"net/http"
	"strconv"
	"time"

	_ "github.com/lib/pq"
)

var db *sql.DB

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

type Config struct {
	ID      int64  `json:"id"`
	Device  int64  `json:"device"`
	Version int    `json:"version"`
	Content string `json:"content"`
}

func createConfigHandler(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()

	deviceIDStr := r.URL.Query().Get("device_id")
	deviceID, err := strconv.ParseInt(deviceIDStr, 10, 64)
	if err != nil {
		http.Error(w, "invalid device_id", http.StatusBadRequest)
		return
	}

	content := r.FormValue("content")
	if content == "" {
		http.Error(w, "content required", http.StatusBadRequest)
		return
	}

	var version int

	err = db.QueryRowContext(
		ctx,
		`SELECT COALESCE(MAX(version),0)+1 FROM configs WHERE device_id = $1`,
		deviceID,
	).Scan(&version)

	if err != nil {
		http.Error(w, "db error", http.StatusInternalServerError)
		return
	}

	_, err = db.ExecContext(
		ctx,
		`INSERT INTO configs(device_id, version, content, created_at)
		 VALUES ($1, $2, $3, now())`,
		deviceID,
		version,
		content,
	)

	if err != nil {
		http.Error(w, "insert error", http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusCreated)
	w.Write([]byte("ok"))
}

func listConfigsHandler(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 3*time.Second)
	defer cancel()

	deviceIDStr := r.URL.Query().Get("device_id")
	deviceID, err := strconv.ParseInt(deviceIDStr, 10, 64)
	if err != nil {
		http.Error(w, "invalid device_id", http.StatusBadRequest)
		return
	}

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
	defer rows.Close()

	var configs []Config

	for rows.Next() {
		var c Config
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

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(configs)
}

func main() {
	http.HandleFunc("/configs/create", createConfigHandler)
	http.HandleFunc("/configs/list", listConfigsHandler)

	log.Fatal(http.ListenAndServe(":8081", nil))
}
