package repository

import (
	"context"
	"database/sql"
	"deviceConfigService/internal/model"
	"deviceConfigService/internal/repository/postgres"
)

type Config interface {
	Create(ctx context.Context, c *model.Config) (*model.Config, error)
	List(ctx context.Context, deviceID int64, limit, offset int) (*model.ConfigListResponse, error)
	Apply(ctx context.Context, id int64) (*model.Config, error)
	GetByID(ctx context.Context, id int64) (*model.Config, error)
}

type Device interface {
	Create(ctx context.Context, d *model.Device) (*model.Device, error)
	List(ctx context.Context, isActive *bool, search string, limit, offset int) (*model.DeviceListResponse, error)
	Update(ctx context.Context, id int64, d *model.Device) (*model.Device, error)
	Delete(ctx context.Context, id int64) error
	ListWithStats(ctx context.Context, isActive *bool, search string, limit, offset int) ([]model.DeviceWithStats, error)
	ListWithoutApplied(ctx context.Context, limit, offset int) (*model.DeviceListResponse, error)
}

type Repository struct {
	Config
	Device
}

func NewRepository(db *sql.DB) *Repository {
	return &Repository{
		Config: postgres.NewConfigRepository(db),
		Device: postgres.NewDeviceRepository(db),
	}
}
