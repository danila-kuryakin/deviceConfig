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

type ConfigHandler struct {
	service *service.Service
}

func NewConfigHandler(s *service.Service) *ConfigHandler {
	return &ConfigHandler{s}
}

func (h *ConfigHandler) Create(w http.ResponseWriter, r *http.Request) {
	parts := strings.Split(r.URL.Path, "/")
	deviceID, _ := strconv.ParseInt(parts[2], 10, 64)

	var c model.Config
	if err := json.NewDecoder(r.Body).Decode(&c); err != nil {
		http.Error(w, "invalid body", http.StatusBadRequest)
		logger.Log.Println("invalid Decode:", err)
		return
	}

	c.DeviceID = deviceID

	cfg, err := h.service.Config.Create(r.Context(), &c)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		logger.Log.Println("invalid Create:", err)
		return
	}

	w.WriteHeader(http.StatusCreated)
	err = json.NewEncoder(w).Encode(cfg)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		logger.Log.Printf("error encoding config: %v", err)
		return
	}
}

func (h *ConfigHandler) List(w http.ResponseWriter, r *http.Request) {

	parts := strings.Split(r.URL.Path, "/")
	deviceID, _ := strconv.ParseInt(parts[2], 10, 64)

	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	offset, _ := strconv.Atoi(r.URL.Query().Get("offset"))

	if limit <= 0 {
		limit = 10
	}
	if offset < 0 {
		offset = 0
	}

	configs, err := h.service.Config.List(r.Context(), deviceID, limit, offset)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		logger.Log.Println("invalid List:", err)
		return
	}

	err = json.NewEncoder(w).Encode(configs)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		logger.Log.Printf("error encoding config: %v", err)
		return
	}
}

func (h *ConfigHandler) Apply(w http.ResponseWriter, r *http.Request) {

	parts := strings.Split(r.URL.Path, "/")
	id, _ := strconv.ParseInt(parts[2], 10, 64)

	config, err := h.service.Apply(r.Context(), id)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		logger.Log.Println("invalid Apply:", err)
		return
	}
	err = json.NewEncoder(w).Encode(config)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		logger.Log.Printf("error encoding config: %v", err)
		return
	}
	//w.WriteHeader(http.StatusOK)
}

func (h *ConfigHandler) GetByID(w http.ResponseWriter, r *http.Request) {
	parts := strings.Split(r.URL.Path, "/")

	id, err := strconv.ParseInt(parts[2], 10, 64)
	if err != nil {
		http.Error(w, "invalid id", http.StatusBadRequest)
		return
	}

	cfg, err := h.service.GetByID(r.Context(), id)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			http.Error(w, "config not found", http.StatusNotFound)
			logger.Log.Println("invalid GetByID:", err)
			return
		}
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	err = json.NewEncoder(w).Encode(cfg)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		logger.Log.Printf("error encoding config: %v", err)
		return
	}
}
