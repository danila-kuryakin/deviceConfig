import { apiClient } from '../api/client';
import type { Device, Config } from '../types';

export class DeviceDetails {
    private container: HTMLElement;
    private deviceId: number;
    private device: Device | null = null;
    private configs: Config[] = [];
    private currentPage: number = 1;
    private totalPages: number = 1;
    private itemsPerPage: number = 5;
    private totalConfigs: number = 0;
    private onBack: () => void;
    private onEdit: (deviceId: number) => void;
    private onConfigClick: (configId: number) => void;  // Новый колбэк

    constructor(containerId: string, deviceId: number, onBack: () => void, onEdit: (deviceId: number) => void, onConfigClick: (configId: number) => void) {
        const element = document.getElementById(containerId);
        if (!element) {
            throw new Error(`Container with id "${containerId}" not found`);
        }
        this.container = element;
        this.deviceId = deviceId;
        this.onBack = onBack;
        this.onEdit = onEdit;
        this.onConfigClick = onConfigClick;
        this.init();
    }

    private async init(): Promise<void> {
        this.render();
        await this.loadDeviceInfo();
        await this.loadConfigs();
    }

    private async loadDeviceInfo(): Promise<void> {
        try {
            const response = await apiClient.getDevices({ page: 1, limit: 100 });
            this.device = response.devices.find(d => d.id === this.deviceId) || null;
            this.renderDeviceInfo();
        } catch (error) {
            console.error('Failed to load device info:', error);
            this.showError('Ошибка загрузки информации об устройстве');
        }
    }

    private async loadConfigs(): Promise<void> {
        try {
            const response = await apiClient.getDeviceConfigs(this.deviceId, {
                page: 1,
                limit: 1000
            });

            if (response && response.configs && Array.isArray(response.configs)) {
                this.totalConfigs = response.configs.length;
                this.totalPages = Math.ceil(this.totalConfigs / this.itemsPerPage);

                const startIndex = (this.currentPage - 1) * this.itemsPerPage;
                const endIndex = startIndex + this.itemsPerPage;
                this.configs = response.configs.slice(startIndex, endIndex);
            } else {
                console.warn('configs не является массивом:', response);
                this.configs = [];
                this.totalConfigs = 0;
                this.totalPages = 1;
            }

            this.updateConfigsInfo();
            this.renderConfigsList();
            this.renderConfigsPagination();
        } catch (error) {
            console.error('Failed to load configs:', error);
            this.showError('Ошибка загрузки конфигураций');
            this.configs = [];
            this.totalConfigs = 0;
            this.totalPages = 1;
            this.updateConfigsInfo();
        }
    }

    private updateConfigsInfo(): void {
        const configsCountSpan = this.container.querySelector('.configs-count');
        const configsPageInfoSpan = this.container.querySelector('.configs-page-info');

        if (configsCountSpan) {
            configsCountSpan.textContent = `Всего конфигураций: ${this.totalConfigs}`;
        }

        if (configsPageInfoSpan) {
            configsPageInfoSpan.textContent = `Страница ${this.currentPage} из ${this.totalPages}`;
        }
    }

    private render(): void {
        this.container.innerHTML = `
      <div class="device-details">
        <div class="details-header">
          <button class="back-btn" id="backBtn">← Назад к списку</button>
          <button class="edit-btn" id="editBtn">✏️ Редактировать</button>
        </div>
        <div class="device-info" id="deviceInfo">
          <div class="loading">Загрузка информации об устройстве...</div>
        </div>
        
        <div class="upload-config-section">
          <h3>Загрузить новую конфигурацию</h3>
          <textarea id="configContent" rows="10" placeholder="Введите конфигурацию..."></textarea>
          <button id="saveConfigBtn" class="save-btn">Сохранить</button>
        </div>

        <div class="configs-history">
          <h3>История конфигураций</h3>
          <div class="configs-info">
            <span class="configs-count">Всего конфигураций: 0</span>
            <span class="configs-page-info">Страница 1 из 1</span>
          </div>
          <div id="configsList">
            <div class="loading">Загрузка конфигураций...</div>
          </div>
          <div id="configsPagination" class="pagination"></div>
        </div>
      </div>
    `;

        this.attachEventListeners();
    }

    private attachEventListeners(): void {
        const backBtn = this.container.querySelector('#backBtn');
        backBtn?.addEventListener('click', () => this.onBack());

        const editBtn = this.container.querySelector('#editBtn');
        editBtn?.addEventListener('click', () => this.onEdit(this.deviceId));

        const saveBtn = this.container.querySelector('#saveConfigBtn');
        saveBtn?.addEventListener('click', () => this.uploadConfig());
    }

    private async uploadConfig(): Promise<void> {
        const textarea = this.container.querySelector('#configContent') as HTMLTextAreaElement;
        const content = textarea.value.trim();

        if (!content) {
            console.warn('⚠️ Пустая конфигурация');
            this.showError('Введите конфигурацию');
            return;
        }

        try {
            const newConfig = await apiClient.uploadConfig(this.deviceId, { content });
            console.log('✅ Конфигурация успешно сохранена:', newConfig);
            textarea.value = '';
            this.currentPage = 1;
            await this.loadConfigs();
        } catch (error) {
            console.error('❌ Ошибка при сохранении конфигурации:', error);
            this.showError('Ошибка при сохранении конфигурации');
        }
    }

    private async markAsApplied(configId: number): Promise<void> {
        try {
            await apiClient.markConfigAsApplied(configId);
            console.log(`✅ Конфигурация ${configId} отмечена как применённая`);
            await this.loadConfigs();
        } catch (error) {
            console.error('❌ Ошибка при отметке конфигурации:', error);
            this.showError('Ошибка при отметке конфигурации');
        }
    }

    private renderDeviceInfo(): void {
        const deviceInfoDiv = this.container.querySelector('#deviceInfo');
        if (!deviceInfoDiv) return;

        if (!this.device) {
            deviceInfoDiv.innerHTML = '<div class="error">Устройство не найдено</div>';
            return;
        }

        const ipAddress = this.device.ip || '—';
        const location = this.device.location || '—';

        deviceInfoDiv.innerHTML = `
      <h2>${this.escapeHtml(this.device.hostname)}</h2>
      <div class="device-properties">
        <p><strong>ID:</strong> ${this.device.id}</p>
        <p><strong>IP адрес:</strong> ${this.escapeHtml(ipAddress)}</p>
        <p><strong>Локация:</strong> ${this.escapeHtml(location)}</p>
        <p><strong>Статус:</strong> 
          <span class="status-badge ${this.device.is_active ? 'active' : 'inactive'}">
            ${this.device.is_active ? 'Активно' : 'Неактивно'}
          </span>
        </p>
        <p><strong>Создано:</strong> ${new Date(this.device.created_at).toLocaleString()}</p>
        <p><strong>Обновлено:</strong> ${new Date(this.device.updated_at).toLocaleString()}</p>
      </div>
    `;
    }

    private renderConfigsList(): void {
        const configsListDiv = this.container.querySelector('#configsList');
        if (!configsListDiv) return;

        if (!this.configs || !Array.isArray(this.configs)) {
            console.log('⚠️ configs не является массивом:', this.configs);
            configsListDiv.innerHTML = '<div class="no-data">Нет конфигураций</div>';
            return;
        }

        if (this.configs.length === 0) {
            console.log('⚠️ Нет конфигураций для отображения');
            configsListDiv.innerHTML = '<div class="no-data">Нет конфигураций</div>';
            return;
        }

        configsListDiv.innerHTML = `
      <table class="configs-table">
        <thead>
          <tr>
            <th>Версия</th>
            <th>Дата создания</th>
            <th>Дата применения</th>
            <th>Действия</th>
          </tr>
        </thead>
        <tbody>
          ${this.configs.map(config => `
            <tr>
              <td>${this.escapeHtml(config.version)}</td>
              <td>${new Date(config.created_at).toLocaleString()}</td>
              <td>
                ${config.applied_at
            ? new Date(config.applied_at).toLocaleString()
            : '<span class="not-applied">Не применена</span>'}
               </td>
              <td>
                <div class="config-actions">
                  <button class="view-config-btn" data-config-id="${config.id}">
                    📄 Конфигурация
                  </button>
                  ${!config.applied_at ? `
                    <button class="apply-btn" data-config-id="${config.id}">
                      ✅ Отметить как применённую
                    </button>
                  ` : ''}
                </div>
               </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;

        // Обработчики для кнопки "Конфигурация"
        configsListDiv.querySelectorAll('.view-config-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const configId = parseInt((e.target as HTMLElement).getAttribute('data-config-id') || '0');
                if (configId) {
                    this.onConfigClick(configId);
                }
            });
        });

        // Обработчики для кнопки "Отметить как применённую"
        configsListDiv.querySelectorAll('.apply-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const configId = parseInt((e.target as HTMLElement).getAttribute('data-config-id') || '0');
                if (configId) {
                    this.markAsApplied(configId);
                }
            });
        });
    }

    private renderConfigsPagination(): void {
        const paginationContainer = this.container.querySelector('#configsPagination');
        if (!paginationContainer) return;

        if (this.totalPages <= 1) {
            paginationContainer.innerHTML = '';
            return;
        }

        let paginationHtml = '<div class="pagination-controls">';

        if (this.currentPage > 1) {
            paginationHtml += `<button class="page-btn" data-page="1">« Первая</button>`;
            paginationHtml += `<button class="page-btn" data-page="${this.currentPage - 1}">← Назад</button>`;
        }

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

        if (this.currentPage < this.totalPages) {
            paginationHtml += `<button class="page-btn" data-page="${this.currentPage + 1}">Вперед →</button>`;
            paginationHtml += `<button class="page-btn" data-page="${this.totalPages}">Последняя »</button>`;
        }

        paginationHtml += '</div>';

        paginationContainer.innerHTML = paginationHtml;

        paginationContainer.querySelectorAll('.page-btn, .page-num-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const page = parseInt((e.target as HTMLElement).getAttribute('data-page') || '0');
                if (page && page !== this.currentPage) {
                    this.currentPage = page;
                    this.loadConfigs();
                }
            });
        });
    }

    private showError(message: string): void {
        const configsListDiv = this.container.querySelector('#configsList');
        if (configsListDiv) {
            configsListDiv.innerHTML = `<div class="error-message">${this.escapeHtml(message)}</div>`;
        }
    }

    private escapeHtml(str: string): string {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }
}