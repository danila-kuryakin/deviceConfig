import { apiClient } from '../api/client';
import type { Device } from '../types';

export class DeviceList {
    private container: HTMLElement;
    private devices: Device[] = [];
    private filterActive: boolean | null = null;
    private filterWithoutApplied: boolean = false;
    private searchQuery: string = '';
    private currentPage: number = 1;
    private totalPages: number = 1;
    private onDeviceSelect: (deviceId: number) => void;
    private onCreateDevice: () => void;

    constructor(containerId: string, onDeviceSelect: (deviceId: number) => void, onCreateDevice: () => void) {
        const element = document.getElementById(containerId);
        if (!element) {
            throw new Error(`Container with id "${containerId}" not found`);
        }
        this.container = element;
        this.onDeviceSelect = onDeviceSelect;
        this.onCreateDevice = onCreateDevice;
        this.init();
    }

    private async init(): Promise<void> {
        this.render();
        await this.loadDevices();
    }

    private async loadDevices(): Promise<void> {
        try {
            let response;
            const params: any = { page: this.currentPage, limit: 10 };

            if (!this.filterWithoutApplied && this.filterActive !== null) {
                params.is_active = this.filterActive;
            }

            if (this.searchQuery) {
                params.search = this.searchQuery;
            }

            if (this.filterWithoutApplied) {
                response = await apiClient.getDevicesWithoutApplied(params);
                console.log("getDevicesWithoutApplied response", response);
            } else {

                response = await apiClient.getDevices(params);
                console.log("getDevices response", response);
            }

            // Проверяем, что response и response.devices существуют
            if (response && response.devices && Array.isArray(response.devices)) {
                this.devices = response.devices;
                this.totalPages = Math.ceil(response.total / response.limit);
            } else {
                console.error('Неверный формат ответа:', response);
                this.devices = [];
                this.totalPages = 1;
            }

            this.renderTable();
        } catch (error) {
            console.error('Failed to load devices:', error);
            this.devices = []; // Сбрасываем в пустой массив при ошибке
            this.showError('Ошибка загрузки устройств');
        }
    }

    private render(): void {
        this.container.innerHTML = `
      <div class="device-list">
        <div class="filters">
          <div class="filter-group">
            <label>
              <input type="radio" name="activeFilter" value="all" ${!this.filterWithoutApplied ? 'checked' : ''}> Все
            </label>
            <label>
              <input type="radio" name="activeFilter" value="active"> Активные
            </label>
            <label>
              <input type="radio" name="activeFilter" value="inactive"> Неактивные
            </label>
            <label>
              <input type="radio" name="activeFilter" value="withoutApplied"> Без применённых конфигураций
            </label>
          </div>
          <div class="search-group">
            <input type="text" id="searchInput" placeholder="Поиск по hostname..." value="${this.escapeHtml(this.searchQuery)}" />
            <button id="searchBtn">Найти</button>
            <button id="resetSearchBtn">Сбросить</button>
            <button id="createDeviceBtn" class="create-btn">Создать</button>
          </div>
        </div>
        <div class="table-container">
          <table class="devices-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Hostname</th>
                <th>IP адрес</th>
                <th>Локация</th>
                <th>Статус</th>
                <th>Действия</th>
                <th>Удалить</th>
              </tr>
            </thead>
            <tbody id="devicesTableBody">
              <tr><td colspan="7">Загрузка...</td></tr>
            </tbody>
          </table>
        </div>
        <div class="pagination" id="pagination"></div>
      </div>
    `;

        this.attachEventListeners();
    }

    private attachEventListeners(): void {
        const radioButtons = this.container.querySelectorAll('input[name="activeFilter"]');
        radioButtons.forEach(radio => {
            radio.addEventListener('change', (e) => {
                const value = (e.target as HTMLInputElement).value;
                console.log('🔄 Изменение фильтра:', value);

                if (value === 'all') {
                    this.filterActive = null;
                    this.filterWithoutApplied = false;
                } else if (value === 'active') {
                    this.filterActive = true;
                    this.filterWithoutApplied = false;
                } else if (value === 'inactive') {
                    this.filterActive = false;
                    this.filterWithoutApplied = false;
                } else if (value === 'withoutApplied') {
                    this.filterWithoutApplied = true;
                    this.filterActive = null;
                }

                this.currentPage = 1;
                this.loadDevices();
            });
        });

        const searchBtn = this.container.querySelector('#searchBtn');
        const searchInput = this.container.querySelector('#searchInput') as HTMLInputElement;
        const resetBtn = this.container.querySelector('#resetSearchBtn');
        const createBtn = this.container.querySelector('#createDeviceBtn');

        searchBtn?.addEventListener('click', () => {
            this.searchQuery = searchInput.value;
            this.currentPage = 1;
            this.loadDevices();
        });

        resetBtn?.addEventListener('click', () => {
            searchInput.value = '';
            this.searchQuery = '';
            this.currentPage = 1;
            this.loadDevices();
        });

        createBtn?.addEventListener('click', () => {
            this.onCreateDevice();
        });
    }

    private async deleteDevice(deviceId: number, event: Event): Promise<void> {
        event.stopPropagation();

        const confirmDelete = confirm(`Вы уверены, что хотите удалить устройство ID: ${deviceId}?`);
        if (!confirmDelete) {
            return;
        }

        try {
            await apiClient.deleteDevice(deviceId);
            console.log('✅ Устройство успешно удалено');
            await this.loadDevices();
        } catch (error) {
            console.error('❌ Ошибка при удалении устройства:', error);
            this.showError('Ошибка при удалении устройства');
        }
    }

    private getDeviceIp(device: Device): string {
        return device.ip || '—';
    }

    private getDeviceLocation(device: Device): string {
        return device.location || '—';
    }

    private renderTable(): void {
        const tbody = this.container.querySelector('#devicesTableBody');
        if (!tbody) return;

        if (!this.devices || !Array.isArray(this.devices)) {
            let message = 'Нет устройств';
            if (this.filterWithoutApplied) {
                message = 'Нет устройств без применённых конфигураций';
            }
            tbody.innerHTML = `<tr><td colspan="7" class="no-data">${message}</td></tr>`;
            this.renderPagination();
            return;
        }

        tbody.innerHTML = this.devices.map(device => {
            const ipAddress = this.getDeviceIp(device);
            const location = this.getDeviceLocation(device);

            return `
        <tr>
          <td>${device.id}</td>
          <td>${this.escapeHtml(device.hostname)}</td>
          <td>${this.escapeHtml(ipAddress)}</td>
          <td>${this.escapeHtml(location)}</td>
          <td>
            <span class="status-badge ${device.is_active ? 'active' : 'inactive'}">
              ${device.is_active ? 'Активно' : 'Неактивно'}
            </span>
          </td>
          <td>
            <button class="view-details-btn" data-device-id="${device.id}">
              Подробнее
            </button>
          </td>
          <td>
            <button class="delete-btn" data-device-id="${device.id}">
              Удалить
            </button>
          </td>
        </tr>
      `;
        }).join('');

        tbody.querySelectorAll('.view-details-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const deviceId = parseInt((e.target as HTMLElement).getAttribute('data-device-id') || '0');
                if (deviceId) {
                    this.onDeviceSelect(deviceId);
                }
            });
        });

        tbody.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const deviceId = parseInt((e.target as HTMLElement).getAttribute('data-device-id') || '0');
                if (deviceId) {
                    await this.deleteDevice(deviceId, e);
                }
            });
        });

        this.renderPagination();
    }

    private renderPagination(): void {
        const paginationContainer = this.container.querySelector('#pagination');
        if (!paginationContainer) return;

        if (this.totalPages <= 1) {
            paginationContainer.innerHTML = '';
            return;
        }

        let paginationHtml = '<div class="pagination-controls">';
        if (this.currentPage > 1) {
            paginationHtml += `<button class="page-btn" data-page="${this.currentPage - 1}">← Назад</button>`;
        }

        paginationHtml += `<span class="page-info">Страница ${this.currentPage} из ${this.totalPages}</span>`;

        if (this.currentPage < this.totalPages) {
            paginationHtml += `<button class="page-btn" data-page="${this.currentPage + 1}">Вперед →</button>`;
        }
        paginationHtml += '</div>';

        paginationContainer.innerHTML = paginationHtml;

        paginationContainer.querySelectorAll('.page-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const page = parseInt((e.target as HTMLElement).getAttribute('data-page') || '0');
                if (page) {
                    this.currentPage = page;
                    this.loadDevices();
                }
            });
        });
    }

    private showError(message: string): void {
        const tbody = this.container.querySelector('#devicesTableBody');
        if (tbody) {
            tbody.innerHTML = `<tr><td colspan="7" class="error-message">${this.escapeHtml(message)}</td></tr>`;
        }
    }

    private escapeHtml(str: string): string {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }
}