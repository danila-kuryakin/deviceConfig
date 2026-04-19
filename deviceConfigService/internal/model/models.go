package model

import "time"

type Device struct {
	ID           int64      `json:"id"`
	Hostname     string     `json:"hostname"`
	IP           string     `json:"ip"`
	Location     string     `json:"location"`
	IsActive     bool       `json:"is_active"`
	CreatedAt    time.Time  `json:"created_at"`
	UpdatedAt    time.Time  `json:"updated_at"`
	ConfigsCount int        `json:"configs_count"`
	LastConfigAt *time.Time `json:"last_config_at"`
}

type Config struct {
	ID        int64      `json:"id"`
	DeviceID  int64      `json:"device_id"`
	Version   int        `json:"version"`
	Content   string     `json:"content"`
	CreatedAt time.Time  `json:"created_at"`
	AppliedAt *time.Time `json:"applied_at"`
}

type DeviceListResponse struct {
	Devices []Device `json:"devices"`
	Total   int      `json:"total"`
	Page    int      `json:"page"`
	Limit   int      `json:"limit"`
}

type ConfigListResponse struct {
	Configs []Config `json:"configs"`
	Total   int      `json:"total"`
	Page    int      `json:"page"`
	Limit   int      `json:"limit"`
}

// список устройств с количеством конфигураций и датой последней конфигурации
type DeviceWithStats struct {
	ID           int64      `json:"id"`
	Hostname     string     `json:"hostname"`
	IP           string     `json:"ip"`
	Location     string     `json:"location"`
	IsActive     bool       `json:"is_active"`
	CreatedAt    time.Time  `json:"created_at"`
	ConfigsCount int        `json:"configs_count"`
	LastConfigAt *time.Time `json:"last_config_at"`
}
