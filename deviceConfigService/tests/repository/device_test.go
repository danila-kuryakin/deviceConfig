package repository

import (
	"context"
	"database/sql"
	"deviceConfigService/internal/repository"
	"testing"

	_ "github.com/lib/pq"

	"deviceConfigService/internal/model"
)

func TestDeviceRepository_CreateAndList(t *testing.T) {

	db, err := sql.Open("postgres", "postgres://deviceConfigUser:pass123@localhost:5432/deviceConfigService?sslmode=disable")
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()

	repo := repository.NewRepository(db)

	device := &model.Device{
		Hostname: "test-host",
		IP:       "10.0.0.1",
		Location: "lab",
		IsActive: true,
	}

	// Создание
	_, err = repo.Device.Create(context.Background(), device)
	if err != nil {
		t.Fatalf("failed to create device: %v", err)
	}

	// Получение списка
	devices, err := repo.Device.List(context.Background(), nil, "test-host", 10, 0)
	if err != nil {
		t.Fatalf("failed to list devices: %v", err)
	}

	found := false
	for _, d := range devices.Devices {
		if d.Hostname == "test-host" {
			found = true
			break
		}
	}
	if !found {
		t.Fatalf("created device not found")
	}
}
