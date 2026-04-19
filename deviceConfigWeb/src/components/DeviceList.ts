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
    private totalDevices: number = 0;
    private itemsPerPage: number = 10;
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
            const params: any = {
                page: 1,
                limit: 1000
            };

            if (!this.filterWithoutApplied && this.filterActive !== null) {
                params.is_active = this.filterActive;
            }

            if (this.searchQuery) {
                params.search = this.searchQuery;
            }

            let response;

            if (this.filterWithoutApplied) {
                response = await apiClient.getDevicesWithoutApplied(params);
            } else {
                response = await apiClient.getDevices(params);
            }

            if (response && response.devices && Array.isArray(response.devices)) {
                this.totalDevices = response.total;
                this.totalPages = Math.ceil(response.total / this.itemsPerPage);

                const startIndex = (this.currentPage - 1) * this.itemsPerPage;
                const endIndex = startIndex + this.itemsPerPage;
                this.devices = response.devices.slice(startIndex, endIndex);
            } else {
                this.devices = [];
                this.totalDevices = 0;
                this.totalPages = 1;
            }
            this.updateDevicesInfo();
            this.renderTable();
            this.renderPagination();
        } catch (error) {
            this.devices = [];
            this.totalDevices = 0;
            this.totalPages = 1;
            this.updateDevicesInfo();
            this.showError('Ошибка загрузки устройств');
        }
    }

    private updateDevicesInfo(): void {
        const devicesCountSpan = this.container.querySelector('.devices-count');
        const devicesPageInfoSpan = this.container.querySelector('.devices-page-info');

        if (devicesCountSpan) {
            let filterText = '';
            if (this.filterWithoutApplied) {
                filterText = ' (без применённых конфигураций)';
            } else if (this.filterActive === true) {
                filterText = ' (активные)';
            } else if (this.filterActive === false) {
                filterText = ' (неактивные)';
            }
            devicesCountSpan.textContent = `Всего устройств${filterText}: ${this.totalDevices}`;
        }

        if (devicesPageInfoSpan) {
            devicesPageInfoSpan.textContent = `Страница ${this.currentPage} из ${this.totalPages}`;
        }
    }

    private render(): void {
        this.container.innerHTML = `
      <div class="device-list">
        <div class="filters">
          <div class="filter-group">
            <label>
              <input type="radio" name="activeFilter" value="all" ${!this.filterWithoutApplied && this.filterActive === null ? 'checked' : ''}> Все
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
        
        <div class="devices-info">
          <span class="devices-count">Всего устройств: 0</span>
          <span class="devices-page-info">Страница 1 из 1</span>
        </div>
        
        <div class="table-container">
          <table class="devices-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Hostname</th>
                <th>IP адрес</th>
                <th>Локация</th>
                <th>Кол-во конфигураций</th>
                <th>Последняя конфигурация</th>
                <th>Статус</th>
                <th>Действия</th>
                <th>Удалить</th>
              </tr>
            </thead>
            <tbody id="devicesTableBody">
              <tr><td colspan="9">Загрузка...</td></tr>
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

    private getDeviceConfigCount(device: Device): string {
        return device.configs_count !== undefined ? device.configs_count.toString() : '0'
    }

    private formatDate(dateString: string): string {
        if (!dateString) return '—';
        try {
            return new Date(dateString).toLocaleString();
        } catch {
            return '—';
        }
    }

    private renderTable(): void {
        const tbody = this.container.querySelector('#devicesTableBody');
        if (!tbody) return;

        if (!this.devices || !Array.isArray(this.devices)) {
            console.error('renderTable: devices не является массивом!', this.devices);
            tbody.innerHTML = '<tr><td colspan="9" class="error-message">Ошибка загрузки данных</td></tr>';
            return;
        }

        if (this.devices.length === 0) {
            let message = 'Нет устройств';
            if (this.filterWithoutApplied) {
                message = 'Нет устройств без применённых конфигураций';
            } else if (this.filterActive === true) {
                message = 'Нет активных устройств';
            } else if (this.filterActive === false) {
                message = 'Нет неактивных устройств';
            }

            if (this.searchQuery) {
                message += ` по запросу "${this.escapeHtml(this.searchQuery)}"`;
            }

            tbody.innerHTML = `<tr><td colspan="9" class="no-data">${message}</td></tr>`;
            return;
        }

        tbody.innerHTML = this.devices.map(device => {
            const ipAddress = this.getDeviceIp(device);
            const location = this.getDeviceLocation(device);
            const configCount = this.getDeviceConfigCount(device);
            const configDate = this.formatDate(device.last_config_at);

            return `
        <tr>
          <td>${device.id}</td>
          <td>${this.escapeHtml(device.hostname)}</td>
          <td>${this.escapeHtml(ipAddress)}</td>
          <td>${this.escapeHtml(location)}</td>
          <td>${this.escapeHtml(configCount)}</td>
          <td>${this.escapeHtml(configDate)}</td>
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
    }

    private renderPagination(): void {
        const paginationContainer = this.container.querySelector('#pagination');
        if (!paginationContainer) return;

        if (this.totalPages <= 1) {
            paginationContainer.innerHTML = '';
            return;
        }

        let paginationHtml = '<div class="pagination-controls">';

        // Кнопка "Первая"
        if (this.currentPage > 1) {
            paginationHtml += `<button class="page-btn" data-page="1">« Первая</button>`;
            paginationHtml += `<button class="page-btn" data-page="${this.currentPage - 1}">← Назад</button>`;
        }

        // Показываем номера страниц
        paginationHtml += '<div class="page-numbers">';

        let startPage = Math.max(1, this.currentPage - 2);
        let endPage = Math.min(this.totalPages, startPage + 4);

        if (endPage - startPage < 4 && startPage > 1) {
            startPage = Math.max(1, endPage - 4);
        }

        for (let i = startPage; i <= endPage; i++) {
            const activeClass = i === this.currentPage ? 'active' : '';
            paginationHtml += `<button class="page-num-btn ${activeClass}" data-page="${i}">${i}</button>`;
        }

        paginationHtml += '</div>';

        // Кнопка "Последняя"
        if (this.currentPage < this.totalPages) {
            paginationHtml += `<button class="page-btn" data-page="${this.currentPage + 1}">Вперед →</button>`;
            paginationHtml += `<button class="page-btn" data-page="${this.totalPages}">Последняя »</button>`;
        }

        paginationHtml += '</div>';

        paginationContainer.innerHTML = paginationHtml;

        // Обработчики для кнопок пагинации
        paginationContainer.querySelectorAll('.page-btn, .page-num-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const page = parseInt((e.target as HTMLElement).getAttribute('data-page') || '0');
                if (page && page !== this.currentPage) {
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