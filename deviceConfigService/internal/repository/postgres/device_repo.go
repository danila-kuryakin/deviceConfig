package postgres

import (
	"context"
	"database/sql"
	"deviceConfigService/internal/logger"
	"deviceConfigService/internal/model"
)

type DeviceRepository struct {
	db *sql.DB
}

func NewDeviceRepository(db *sql.DB) *DeviceRepository {
	return &DeviceRepository{db: db}
}

func (r *DeviceRepository) Create(ctx context.Context, d *model.Device) (*model.Device, error) {
	query := `
		INSERT INTO devices (hostname, ip, location, is_active)
		VALUES ($1, $2, $3, $4)
		RETURNING id, hostname, ip, location, is_active, created_at
	`

	var device model.Device
	err := r.db.QueryRowContext(
		ctx,
		query,
		d.Hostname,
		d.IP,
		d.Location,
		d.IsActive,
	).Scan(
		&device.ID,
		&device.Hostname,
		&device.IP,
		&device.Location,
		&device.IsActive,
		&device.CreatedAt,
	)

	if err != nil {
		return nil, err
	}

	return &device, nil
}

func (r *DeviceRepository) List(ctx context.Context, isActive *bool, search string, limit, offset int) (*model.DeviceListResponse, error) {

	query := `
	SELECT 
	    d.id, 
	    d.hostname, 
	    d.ip, 
	    d.location, 
	    d.is_active, 
	    d.created_at,
	    COUNT(c.id) AS configs_count,
		MAX(c.created_at) AS last_config_at
	FROM devices d
	LEFT JOIN configs c ON c.device_id = d.id
	WHERE ($1::boolean IS NULL OR d.is_active = $1)
	  AND ($2 = '' OR hostname ILIKE '%' || $2 || '%')
	GROUP BY d.id
	ORDER BY d.id DESC
	LIMIT $3 OFFSET $4
	`

	var active interface{}
	if isActive != nil {
		active = *isActive
	} else {
		active = nil
	}

	rows, err := r.db.QueryContext(
		ctx,
		query,
		active,
		search,
		limit,
		offset,
	)
	if err != nil {
		return nil, err
	}
	defer func(rows *sql.Rows) {
		err := rows.Close()
		if err != nil {
			logger.Log.Printf("Error closing rows: %v", err)
		}
	}(rows)

	var devices []model.Device

	for rows.Next() {
		var d model.Device

		if err := rows.Scan(
			&d.ID,
			&d.Hostname,
			&d.IP,
			&d.Location,
			&d.IsActive,
			&d.CreatedAt,
			&d.ConfigsCount,
			&d.LastConfigAt,
		); err != nil {
			return nil, err
		}

		devices = append(devices, d)
	}

	if err := rows.Err(); err != nil {
		return nil, err
	}

	var resp = &model.DeviceListResponse{
		Devices: devices,
		Total:   len(devices),
		Page:    1,
		Limit:   len(devices),
	}

	return resp, nil
}

func (r *DeviceRepository) Update(ctx context.Context, id int64, d *model.Device) (*model.Device, error) {

	query := `
	UPDATE devices
	SET hostname = $1,
	    ip = $2,
	    location = $3,
	    is_active = $4
	WHERE id = $5
	RETURNING id, hostname, ip, location, is_active, created_at
	`

	var device model.Device
	err := r.db.QueryRowContext(
		ctx,
		query,
		d.Hostname,
		d.IP,
		d.Location,
		d.IsActive,
		id,
	).Scan(
		&device.ID,
		&device.Hostname,
		&device.IP,
		&device.Location,
		&device.IsActive,
		&device.CreatedAt,
	)

	if err != nil {
		return nil, err
	}

	return &device, nil
}

func (r *DeviceRepository) Delete(ctx context.Context, id int64) error {
	query := `DELETE FROM devices WHERE id = $1`
	result, err := r.db.ExecContext(ctx, query, id)
	if err != nil {

		return err
	}

	rows, err := result.RowsAffected()
	if err != nil {
		return err
	}

	if rows == 0 {
		return sql.ErrNoRows
	}

	return nil
}

func (r *DeviceRepository) ListWithStats(ctx context.Context, isActive *bool, search string, limit, offset int) ([]model.DeviceWithStats, error) {

	query := `
	SELECT 
		d.id,
		d.hostname,
		d.ip,
		d.location,
		d.is_active,
		d.created_at,
		COUNT(c.id) AS configs_count,
		MAX(c.created_at) AS last_config_at
	FROM devices d
	LEFT JOIN configs c ON c.device_id = d.id
	GROUP BY d.id
	ORDER BY d.id
	`

	rows, err := r.db.QueryContext(ctx, query)
	if err != nil {
		return nil, err
	}
	defer func(rows *sql.Rows) {
		err := rows.Close()
		if err != nil {
			logger.Log.Println("Error closing rows: ", err)
		}
	}(rows)

	var devices []model.DeviceWithStats

	for rows.Next() {
		var d model.DeviceWithStats

		if err := rows.Scan(
			&d.ID,
			&d.Hostname,
			&d.IP,
			&d.Location,
			&d.IsActive,
			&d.CreatedAt,
			&d.ConfigsCount,
			&d.LastConfigAt,
		); err != nil {
			return nil, err
		}

		devices = append(devices, d)
	}

	return devices, nil
}

func (r *DeviceRepository) ListWithoutApplied(ctx context.Context, limit, offset int) (*model.DeviceListResponse, error) {
	query := `
	SELECT id, hostname, ip, location, is_active, created_at
	FROM devices d
	WHERE NOT EXISTS (
	    SELECT 1
	    FROM configs c
	    WHERE c.device_id = d.id
	      AND c.applied_at IS NOT NULL
	)
	ORDER BY created_at DESC
	LIMIT $1 OFFSET $2
	`

	rows, err := r.db.QueryContext(ctx, query, limit, offset)
	if err != nil {
		return nil, err
	}
	defer func(rows *sql.Rows) {
		err := rows.Close()
		if err != nil {
			logger.Log.Println("Error closing rows: ", err)
		}
	}(rows)

	var devices []model.Device

	for rows.Next() {
		var d model.Device
		if err := rows.Scan(
			&d.ID,
			&d.Hostname,
			&d.IP,
			&d.Location,
			&d.IsActive,
			&d.CreatedAt,
		); err != nil {
			return nil, err
		}
		devices = append(devices, d)
	}

	var resp = &model.DeviceListResponse{
		Devices: devices,
		Total:   len(devices),
		Page:    1,
		Limit:   len(devices),
	}

	return resp, nil
}
