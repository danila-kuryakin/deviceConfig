package postgres

import (
	"context"
	"database/sql"
	"deviceConfigService/internal/logger"

	"deviceConfigService/internal/model"
)

type ConfigRepository struct {
	db *sql.DB
}

func NewConfigRepository(db *sql.DB) *ConfigRepository {
	return &ConfigRepository{db: db}
}

func (r *ConfigRepository) Create(ctx context.Context, c *model.Config) (*model.Config, error) {
	query := `
		INSERT INTO configs (device_id, version, content)
		SELECT $1,
		       COALESCE(MAX(version), 0) + 1,
		       $2
		FROM configs
		WHERE device_id = $1
		RETURNING id, device_id, version, content, created_at, applied_at
	`

	var cfg model.Config
	err := r.db.QueryRowContext(
		ctx,
		query,
		c.DeviceID,
		c.Content,
	).Scan(
		&cfg.ID,
		&cfg.DeviceID,
		&cfg.Version,
		&cfg.Content,
		&cfg.CreatedAt,
		&cfg.AppliedAt,
	)

	if err != nil {
		return nil, err
	}

	return &cfg, nil
}

func (r *ConfigRepository) List(ctx context.Context, deviceID int64, limit, offset int) (*model.ConfigListResponse, error) {
	query := `
    SELECT id, device_id, version, content, created_at, applied_at
    FROM configs
    WHERE device_id=$1
    ORDER BY created_at DESC
    LIMIT $2 OFFSET $3
    `
	rows, err := r.db.QueryContext(ctx, query, deviceID, limit, offset)
	if err != nil {
		return nil, err
	}
	defer func(rows *sql.Rows) {
		err := rows.Close()
		if err != nil {
			logger.Log.Println("List. Error closing rows: ", err)
		}
	}(rows)

	var result []model.Config
	for rows.Next() {
		var c model.Config
		if err := rows.Scan(
			&c.ID,
			&c.DeviceID,
			&c.Version,
			&c.Content,
			&c.CreatedAt,
			&c.AppliedAt,
		); err != nil {
			return nil, err
		}
		result = append(result, c)
	}

	var resp = &model.ConfigListResponse{
		Configs: result,
		Total:   len(result),
		Page:    1,
		Limit:   len(result),
	}

	return resp, nil
}

func (r *ConfigRepository) Apply(ctx context.Context, id int64) (*model.Config, error) {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return nil, err
	}
	defer func(tx *sql.Tx) {
		err := tx.Rollback()
		if err != nil {
			logger.Log.Println("Apply. Rollback error:", err)
		}
	}(tx)

	// получаем device_id
	var deviceID int64
	err = tx.QueryRowContext(
		ctx,
		`SELECT device_id FROM configs WHERE id = $1`,
		id,
	).Scan(&deviceID)
	if err != nil {
		return nil, err
	}

	_, err = tx.ExecContext(
		ctx,
		`UPDATE configs SET applied_at = NULL WHERE device_id = $1`,
		deviceID,
	)
	if err != nil {
		return nil, err
	}

	// применяем выбранный конфиг
	var cfg model.Config
	err = tx.QueryRowContext(
		ctx,
		`
		UPDATE configs
		SET applied_at = NOW()
		WHERE id = $1
		RETURNING id, device_id, version, content, created_at, applied_at
		`,
		id,
	).Scan(
		&cfg.ID,
		&cfg.DeviceID,
		&cfg.Version,
		&cfg.Content,
		&cfg.CreatedAt,
		&cfg.AppliedAt,
	)
	if err != nil {
		return nil, err
	}

	if err := tx.Commit(); err != nil {
		return nil, err
	}

	return &cfg, nil
}

func (r *ConfigRepository) GetByID(ctx context.Context, id int64) (*model.Config, error) {
	query := `
		SELECT id, device_id, version, content, created_at, applied_at
		FROM configs
		WHERE id = $1
	`

	var c model.Config

	err := r.db.QueryRowContext(ctx, query, id).Scan(
		&c.ID,
		&c.DeviceID,
		&c.Version,
		&c.Content,
		&c.CreatedAt,
		&c.AppliedAt,
	)

	if err != nil {
		return nil, err
	}

	return &c, nil
}
