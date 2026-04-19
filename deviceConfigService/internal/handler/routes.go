package handler

import (
	"deviceConfigService/internal/logger"
	"net/http"
	"strings"
)

func enableCORS(w http.ResponseWriter) {
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
	w.Header().Set("Content-Type", "application/json")
}

func (h *Handler) InitRoutes() *http.ServeMux {
	mux := http.NewServeMux()

	mux.HandleFunc("/devices", func(w http.ResponseWriter, r *http.Request) {
		enableCORS(w)
		logger.Log.Println("Devices handler: ", r.Method)

		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusOK)
			return
		}

		switch r.Method {
		case http.MethodPost:
			h.Device.Create(w, r)
		case http.MethodGet:
			h.Device.List(w, r)
		default:
			http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		}
	})

	mux.HandleFunc("/devices/", func(w http.ResponseWriter, r *http.Request) {
		enableCORS(w)
		logger.Log.Println("Devices handler/: ", r.Method, r.URL.Path)

		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusOK)
			return
		}

		if strings.HasSuffix(r.URL.Path, "/configs") {
			switch r.Method {
			case http.MethodPost:
				h.Config.Create(w, r)
			case http.MethodGet:
				h.Config.List(w, r)
			default:
				http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
			}
			return
		}
		if strings.HasSuffix(r.URL.Path, "") {
			switch r.Method {
			case http.MethodDelete:
				h.Device.Delete(w, r)
			case http.MethodPut:
				h.Device.Update(w, r)
			default:
				http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
			}
			return
		}

		http.NotFound(w, r)
	})

	mux.HandleFunc("/configs/", func(w http.ResponseWriter, r *http.Request) {
		enableCORS(w)
		logger.Log.Println("Devices configs: ", r.Method, r.URL.Path)

		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusOK)
			return
		}

		if strings.HasSuffix(r.URL.Path, "/apply") {
			if r.Method == http.MethodPost {
				h.Config.Apply(w, r)
				return
			}
			http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
			return
		}

		if strings.HasSuffix(r.URL.Path, "") {
			switch r.Method {
			case http.MethodGet:

				h.Config.GetByID(w, r)
			default:
				http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
			}
			return
		}

		http.NotFound(w, r)
	})

	mux.HandleFunc("/devices/without-applied", func(w http.ResponseWriter, r *http.Request) {
		enableCORS(w)
		logger.Log.Println("Without applied: ", r.Method, r.URL.Path)

		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusOK)
			return
		}

		if r.Method == http.MethodGet {
			h.Device.ListWithoutApplied(w, r)
			return
		}

		http.NotFound(w, r)
	})

	mux.HandleFunc("/devices/stats", func(w http.ResponseWriter, r *http.Request) {
		enableCORS(w)
		logger.Log.Println("Devices stats: ", r.Method, r.URL.Path)

		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusOK)
			return
		}
		if r.Method == http.MethodGet {
			h.Device.ListWithStats(w, r)
			return
		}

		http.NotFound(w, r)
	})

	return mux
}
