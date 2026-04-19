package service

import (
	"context"
	"deviceConfigService/internal/model"
	"deviceConfigService/internal/repository"
)

type DeviceService struct {
	repo *repository.Repository
}

func NewDeviceService(r *repository.Repository) *DeviceService {
	return &DeviceService{repo: r}
}

func (s *DeviceService) Create(ctx context.Context, d *model.Device) (*model.Device, error) {
	return s.repo.Device.Create(ctx, d)
}

func (s *DeviceService) List(ctx context.Context, isActive *bool, search string, limit, offset int) (*model.DeviceListResponse, error) {
	return s.repo.Device.List(ctx, isActive, search, limit, offset)
}

func (s *DeviceService) Update(ctx context.Context, id int64, d *model.Device) (*model.Device, error) {
	return s.repo.Update(ctx, id, d)
}

func (s *DeviceService) Delete(ctx context.Context, id int64) error {
	return s.repo.Device.Delete(ctx, id)
}

func (s *DeviceService) ListWithStats(ctx context.Context, isActive *bool, search string, limit, offset int) ([]model.DeviceWithStats, error) {
	return s.repo.ListWithStats(ctx, isActive, search, limit, offset)
}

func (s *DeviceService) ListWithoutApplied(ctx context.Context, limit, offset int) (*model.DeviceListResponse, error) {
	return s.repo.ListWithoutApplied(ctx, limit, offset)
}
