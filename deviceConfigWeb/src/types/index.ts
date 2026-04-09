export interface Device {
    id: number;
    hostname: string;
    ip: string;
    location: string;
    is_active: boolean;
    created_at: string;
    updated_at: string;
}

export interface Config {
    id: number;
    device_id: number;
    version: string;
    content: string;
    created_at: string;
    applied_at: string | null;
}

export interface CreateDeviceDto {
    hostname: string;
    ip: string;
    location: string;
    is_active?: boolean;
}

export interface CreateConfigDto {
    content: string;
}

export interface ApiResponse<T> {
    data: T;
    message?: string;
}

export interface DeviceListResponse {
    devices: Device[];
    total: number;
    page: number;
    limit: number;
}

export interface ConfigListResponse {
    configs: Config[];
    total: number;
    page: number;
    limit: number;
}