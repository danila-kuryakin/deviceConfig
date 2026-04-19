package handler

import (
	"database/sql"
	"deviceConfigService/internal/logger"
	"encoding/json"
	"errors"
	"net/http"
	"strconv"
	"strings"

	"deviceConfigService/internal/model"
	"deviceConfigService/internal/service"
)

type DeviceHandler struct {
	service *service.Service
}

func NewDeviceHandler(s *service.Service) *DeviceHandler {
	return &DeviceHandler{s}
}

func (h *DeviceHandler) Create(w http.ResponseWriter, r *http.Request) {
	var d model.Device

	if err := json.NewDecoder(r.Body).Decode(&d); err != nil {
		http.Error(w, "invalid request body", http.StatusBadRequest)
		logger.Log.Println("invalid Decode:", err)
		return
	}

	device, err := h.service.Device.Create(r.Context(), &d)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		logger.Log.Println("invalid Create:", err)
		return
	}

	err = json.NewEncoder(w).Encode(device)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		logger.Log.Println("error encoding response:", err)
		return
	}
}

func (h *DeviceHandler) List(w http.ResponseWriter, r *http.Request) {
	query := r.URL.Query()

	var isActive *bool
	if v := query.Get("is_active"); v != "" {
		b, _ := strconv.ParseBool(v)
		isActive = &b
	}

	search := query.Get("search")

	limit, _ := strconv.Atoi(query.Get("limit"))
	offset, _ := strconv.Atoi(query.Get("offset"))

	if limit <= 0 {
		limit = 10
	}
	if offset < 0 {
		offset = 0
	}

	devices, err := h.service.Device.List(
		r.Context(),
		isActive,
		search,
		limit,
		offset,
	)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		logger.Log.Println("invalid List:", err)
		return
	}

	err = json.NewEncoder(w).Encode(devices)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		logger.Log.Println("error encoding response:", err)
		return
	}
}

func (h *DeviceHandler) Update(w http.ResponseWriter, r *http.Request) {
	parts := strings.Split(r.URL.Path, "/")

	id, err := strconv.ParseInt(parts[2], 10, 64)
	if err != nil {
		http.Error(w, "invalid device id", http.StatusBadRequest)
		logger.Log.Println("invalid device id:", err)
		return
	}

	var d model.Device
	if err := json.NewDecoder(r.Body).Decode(&d); err != nil {
		http.Error(w, "invalid Decode:", http.StatusBadRequest)
		return
	}

	device, err := h.service.Device.Update(r.Context(), id, &d)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			http.Error(w, "device not found", http.StatusNotFound)
			logger.Log.Println("device not found:", err)
			return
		}
		http.Error(w, err.Error(), http.StatusInternalServerError)
		logger.Log.Println("error encoding response:", err)
		return
	}

	err = json.NewEncoder(w).Encode(device)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		logger.Log.Println("error encoding response:", err)
		return
	}
}

func (h *DeviceHandler) Delete(w http.ResponseWriter, r *http.Request) {
	parts := strings.Split(r.URL.Path, "/")

	id, err := strconv.ParseInt(parts[2], 10, 64)
	if err != nil {
		http.Error(w, "invalid device id", http.StatusBadRequest)
		logger.Log.Println("invalid device id:", err)
		return
	}

	err = h.service.Device.Delete(r.Context(), id)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			http.Error(w, "device not found", http.StatusNotFound)
			logger.Log.Println("device not found:", err)
			return
		}
		http.Error(w, err.Error(), http.StatusInternalServerError)
		logger.Log.Println("error encoding response:", err)
		return
	}

	w.WriteHeader(http.StatusNoContent)
}

func (h *DeviceHandler) ListWithStats(w http.ResponseWriter, r *http.Request) {
	query := r.URL.Query()

	var isActive *bool
	if v := query.Get("is_active"); v != "" {
		b, _ := strconv.ParseBool(v)
		isActive = &b
	}

	search := query.Get("search")

	limit, _ := strconv.Atoi(query.Get("limit"))
	offset, _ := strconv.Atoi(query.Get("offset"))

	if limit <= 0 {
		limit = 10
	}
	if offset < 0 {
		offset = 0
	}
	devices, err := h.service.Device.ListWithStats(
		r.Context(),
		isActive,
		search,
		limit,
		offset,
	)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		logger.Log.Println("invalid ListWithStats:", err)
		return
	}

	err = json.NewEncoder(w).Encode(devices)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		logger.Log.Println("error encoding response:", err)
		return
	}
}

func (h *DeviceHandler) ListWithoutApplied(w http.ResponseWriter, r *http.Request) {
	query := r.URL.Query()

	limit, _ := strconv.Atoi(query.Get("limit"))
	offset, _ := strconv.Atoi(query.Get("offset"))

	if limit <= 0 {
		limit = 10
	}
	if offset < 0 {
		offset = 0
	}

	devices, err := h.service.Device.ListWithoutApplied(
		r.Context(),
		limit,
		offset,
	)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		logger.Log.Println("invalid ListWithoutApplied:", err)
		return
	}

	err = json.NewEncoder(w).Encode(devices)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		logger.Log.Println("error encoding response:", err)
		return
	}
}
