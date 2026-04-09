CREATE TABLE devices
(
    id SERIAL PRIMARY KEY,
    hostname TEXT NOT NULL,
    ip TEXT NOT NULL,
    location TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE configs
(
    id SERIAL PRIMARY KEY,
    device_id INT NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
    version INT NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT now(),
    applied_at TIMESTAMP NULL
);

CREATE INDEX idx_devices_hostname ON devices(hostname);
CREATE INDEX idx_configs_device_id ON configs(device_id);