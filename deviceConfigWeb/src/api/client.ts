import {
    Device,
    Config,
    CreateDeviceDto,
    CreateConfigDto,
    DeviceListResponse, ConfigListResponse
} from '../types';

// const API_BASE_URL = 'http://localhost:8081'; // для отладки
const API_BASE_URL = '/api'; // для docker + nginx

class ApiClient {
    private async request<T>(
        endpoint: string,
        options: RequestInit = {}
    ): Promise<T> {
        const url = `${API_BASE_URL}${endpoint}`;
        const method = options.method || 'GET';

        console.group(`📤 API Request: ${method} ${endpoint}`);
        console.log('URL:', url);
        console.log('Options:', { ...options, body: options.body ? '...[body]' : undefined });
        if (options.body) {
            try {
                const bodyParsed = JSON.parse(options.body as string);
                console.log('Body:', bodyParsed);
            } catch (e) {
                console.log('Body:', options.body);
            }
        }
        console.groupEnd();

        const startTime = Date.now();

        try {
            const response = await fetch(url, {
                headers: {
                    'Content-Type': 'application/json',
                    ...options.headers,
                },
                ...options,
            });

            const duration = Date.now() - startTime;
            const responseData = await response.json().catch(() => ({}));

            console.group(`📥 API Response: ${method} ${endpoint} (${duration}ms)`);
            console.log('Status:', response.status, response.statusText);
            console.log('Response:', responseData);
            console.groupEnd();

            if (!response.ok) {
                throw new Error(responseData.message || `HTTP ${response.status}: ${response.statusText}`);
            }

            return responseData;
        } catch (error) {
            const duration = Date.now() - startTime;
            console.group(`❌ API Error: ${method} ${endpoint} (${duration}ms)`);
            console.error('Error:', error);
            console.groupEnd();
            throw error;
        }
    }

    async createDevice(data: CreateDeviceDto): Promise<Device> {
        console.log('🏷️ POST /devices - Создание нового устройства:', data);
        return this.request<Device>('/devices', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updateDevice(deviceId: number, deviceData: CreateDeviceDto): Promise<void> {
        console.log(`📤 PUT devices/${deviceId} - Обновление устройства`);
        return this.request<void>(`/devices/${deviceId}`, {
            method: 'PUT',
            body: JSON.stringify(deviceData),
        });
    }

    async getDevices(params?: {
        is_active?: boolean;
        search?: string;
        page?: number;
        limit?: number;
    }): Promise<DeviceListResponse> {
        console.log('🔍 GET /devices - Получение устройств');

        const queryParams = new URLSearchParams();
        if (params?.is_active !== undefined) {
            queryParams.append('is_active', String(params.is_active));
        }
        if (params?.search) {
            queryParams.append('search', params.search);
        }
        if (params?.page) {
            queryParams.append('page', String(params.page));
        }
        if (params?.limit) {
            queryParams.append('limit', String(params.limit));
        }

        const query = queryParams.toString();
        return this.request<DeviceListResponse>(`/devices${query ? `?${query}` : ''}`);
    }

    async getDevicesWithoutApplied(params?: {
        is_active?: boolean;
        search?: string;
        page?: number;
        limit?: number;
    }): Promise<DeviceListResponse> {
        console.log('🔍 GET /devices/without-applied - Получение устройств без применённых конфигураций');

        const queryParams = new URLSearchParams();
        if (params?.is_active !== undefined) {
            queryParams.append('is_active', String(params.is_active));
        }
        if (params?.search) {
            queryParams.append('search', params.search);
        }
        if (params?.page) {
            queryParams.append('page', String(params.page));
        }
        if (params?.limit) {
            queryParams.append('limit', String(params.limit));
        }

        const query = queryParams.toString();
        return this.request<DeviceListResponse>( `/devices/without-applied${query ? `?${query}` : ''}`);
    }

    async deleteDevice(deviceId: number): Promise<void> {
        console.log(`🗑️ DELETE /devices/${deviceId} - Удаление устройства`);
        return this.request<void>(`/devices/${deviceId}`, {
            method: 'DELETE',
        });
    }

    async getDeviceConfigs(
        deviceId: number,
        params?: { page?: number; limit?: number }
    ): Promise<ConfigListResponse> {
        const queryParams = new URLSearchParams();
        if (params?.page) queryParams.append('page', String(params.page));
        if (params?.limit) queryParams.append('limit', String(params.limit));

        const query = queryParams.toString();
        return this.request<ConfigListResponse>(`/devices/${deviceId}/configs${query ? `?${query}` : ''}`);
    }

    // Новый метод для получения конфигурации по ID
    async getConfigById(configId: number): Promise<Config> {
        console.log(`📋 GET /configs/${configId} - Получение конфигурации по ID`);
        return this.request<Config>(`/configs/${configId}`);
    }

    async uploadConfig(deviceId: number, data: CreateConfigDto): Promise<Config> {
        return this.request<Config>(`/devices/${deviceId}/configs`, {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async markConfigAsApplied(configId: number): Promise<Config> {
        return this.request<Config>(`/configs/${configId}/apply`, {
            method: 'POST',
        });
    }
}

export const apiClient = new ApiClient();