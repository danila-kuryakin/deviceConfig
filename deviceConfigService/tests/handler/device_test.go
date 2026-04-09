package handler

import (
	"bytes"
	"context"
	"deviceConfigService/internal/service"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"deviceConfigService/internal/handler"
	"deviceConfigService/internal/model"
)

type mockDeviceService struct{}

func (m *mockDeviceService) Create(ctx context.Context, d *model.Device) (*model.Device, error) {
	return &model.Device{
		ID:       1,
		Hostname: d.Hostname,
		IP:       d.IP,
	}, nil
}
func (m *mockDeviceService) List(ctx context.Context, isActive *bool, search string, limit, offset int) (*model.DeviceListResponse, error) {
	return &model.DeviceListResponse{
		Devices: []model.Device{
			{
				ID:       1,
				Hostname: "host1",
			},
		},
		Total: 1,
		Page:  1,
		Limit: 1,
	}, nil
}

func (m *mockDeviceService) Update(ctx context.Context, id int64, d *model.Device) (*model.Device, error) {
	return &model.Device{
		ID:       id,
		Hostname: d.Hostname,
		IP:       d.IP,
		Location: d.Location,
		IsActive: d.IsActive,
	}, nil
}

func (m *mockDeviceService) Delete(ctx context.Context, id int64) error {
	return nil
}

func (m *mockDeviceService) ListWithStats(ctx context.Context) ([]model.DeviceWithStats, error) {
	return []model.DeviceWithStats{
		{
			ID:           1,
			Hostname:     "host1",
			ConfigsCount: 3,
		},
	}, nil
}

func (m *mockDeviceService) ListWithoutApplied(ctx context.Context, limit int, offset int) (*model.DeviceListResponse, error) {
	return &model.DeviceListResponse{
		Devices: []model.Device{
			{
				ID:       2,
				Hostname: "host-without-config",
			},
		},
		Total: 1,
		Page:  1,
		Limit: 1,
	}, nil
}

func TestDeviceHandler_Create(t *testing.T) {
	agg := &service.Service{
		Device: &mockDeviceService{},
	}

	h := handler.NewDeviceHandler(agg)

	body := map[string]interface{}{
		"hostname":  "host1",
		"ip":        "10.0.0.1",
		"location":  "lab",
		"is_active": true,
	}
	b, _ := json.Marshal(body)
	req := httptest.NewRequest(http.MethodPost, "/devices", bytes.NewReader(b))
	w := httptest.NewRecorder()

	h.Create(w, req)

	if w.Result().StatusCode != http.StatusOK {
		t.Fatalf("expected 200, got %d", w.Result().StatusCode)
	}
}

func TestDeviceHandler_List(t *testing.T) {
	agg := &service.Service{
		Device: &mockDeviceService{},
	}
	h := handler.NewDeviceHandler(agg)

	req := httptest.NewRequest(http.MethodGet, "/devices", nil)
	w := httptest.NewRecorder()

	h.List(w, req)

	if w.Result().StatusCode != http.StatusOK {
		t.Fatalf("expected 200, got %d", w.Result().StatusCode)
	}
}
