package handler

import (
	"net/http"

	"deviceConfigService/internal/service"
)

type Config interface {
	Create(w http.ResponseWriter, r *http.Request)
	List(w http.ResponseWriter, r *http.Request)
	Apply(w http.ResponseWriter, r *http.Request)
	GetByID(w http.ResponseWriter, r *http.Request)
}

type Device interface {
	Create(w http.ResponseWriter, r *http.Request)
	List(w http.ResponseWriter, r *http.Request)
	Update(w http.ResponseWriter, r *http.Request)
	Delete(w http.ResponseWriter, r *http.Request)
	ListWithStats(w http.ResponseWriter, r *http.Request)
	ListWithoutApplied(w http.ResponseWriter, r *http.Request)
}

type Handler struct {
	Config
	Device
}

func NewHandler(service *service.Service) *Handler {
	return &Handler{
		Config: NewConfigHandler(service),
		Device: NewDeviceHandler(service),
	}
}
