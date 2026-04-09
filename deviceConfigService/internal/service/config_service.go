package service

import (
	"context"
	"deviceConfigService/internal/model"
	"deviceConfigService/internal/repository"
)

type ConfigService struct {
	repo *repository.Repository
}

func NewConfigService(r *repository.Repository) *ConfigService {
	return &ConfigService{repo: r}
}

func (s *ConfigService) Create(ctx context.Context, c *model.Config) (*model.Config, error) {
	return s.repo.Config.Create(ctx, c)
}

func (s *ConfigService) List(ctx context.Context, deviceID int64, limit, offset int) (*model.ConfigListResponse, error) {
	return s.repo.Config.List(ctx, deviceID, limit, offset)
}

func (s *ConfigService) Apply(ctx context.Context, id int64) (*model.Config, error) {
	return s.repo.Config.Apply(ctx, id)
}

func (s *ConfigService) GetByID(ctx context.Context, id int64) (*model.Config, error) {
	return s.repo.GetByID(ctx, id)
}
