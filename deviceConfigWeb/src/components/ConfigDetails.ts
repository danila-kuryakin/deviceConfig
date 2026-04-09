import { apiClient } from '../api/client';
import type { Config, Device } from '../types';

export class ConfigDetails {
    private container: HTMLElement;
    private configId: number;
    private config: Config | null = null;
    private device: Device | null = null;
    private onBack: () => void;

    constructor(containerId: string, configId: number, onBack: () => void) {
        const element = document.getElementById(containerId);
        if (!element) {
            throw new Error(`Container with id "${containerId}" not found`);
        }
        this.container = element;
        this.configId = configId;
        this.onBack = onBack;
        this.init();
    }

    private async init(): Promise<void> {
        this.render();
        await this.loadConfigInfo();
    }

    private async loadConfigInfo(): Promise<void> {
        try {
            // Получаем конфигурацию по ID
            this.config = await apiClient.getConfigById(this.configId);
            console.log('✅ Конфигурация загружена:', this.config);

            // Получаем информацию об устройстве
            if (this.config && this.config.device_id) {
                const devicesResponse = await apiClient.getDevices({ page: 1, limit: 1000 });
                this.device = devicesResponse.devices.find(d => d.id === this.config?.device_id) || null;
                console.log('✅ Устройство найдено:', this.device);
            }

            if (this.config) {
                this.renderConfigInfo();
            } else {
                this.showError('Конфигурация не найдена');
            }
        } catch (error) {
            console.error('Failed to load config info:', error);
            this.showError('Ошибка загрузки информации о конфигурации');
        }
    }

    private render(): void {
        this.container.innerHTML = `
      <div class="config-details">
        <div class="details-header">
          <button class="back-btn" id="backBtn">← Назад к устройству</button>
        </div>
        <div class="config-info" id="configInfo">
          <div class="loading">Загрузка информации о конфигурации...</div>
        </div>
        
        <div class="config-content-section">
          <h3>Содержимое конфигурации</h3>
          <pre id="configContent" class="config-content"></pre>
        </div>
      </div>
    `;

        this.attachEventListeners();
    }

    private attachEventListeners(): void {
        const backBtn = this.container.querySelector('#backBtn');
        backBtn?.addEventListener('click', () => {
            if (this.device) {
                // Возвращаемся к устройству
                this.onBack();
            } else {
                // Если устройства нет, возвращаемся к списку
                this.onBack();
            }
        });
    }

    private renderConfigInfo(): void {
        const configInfoDiv = this.container.querySelector('#configInfo');
        if (!configInfoDiv) return;

        if (!this.config) {
            configInfoDiv.innerHTML = '<div class="error">Конфигурация не найдена</div>';
            return;
        }

        const createdAt = new Date(this.config.created_at).toLocaleString();
        const appliedAt = this.config.applied_at ? new Date(this.config.applied_at).toLocaleString() : 'Не применена';
        const status = this.config.applied_at ? 'Применена' : 'Не применена';
        const statusClass = this.config.applied_at ? 'applied' : 'not-applied-status';

        configInfoDiv.innerHTML = `
      <h2>Конфигурация #${this.config.id}</h2>
      <div class="config-properties">
        <div class="property-group">
          <h3>Общая информация</h3>
          <p><strong>ID конфигурации:</strong> ${this.config.id}</p>
          <p><strong>Версия:</strong> ${this.escapeHtml(this.config.version)}</p>
          ${this.device ? `
            <p><strong>Устройство:</strong> ${this.escapeHtml(this.device.hostname)} (ID: ${this.device.id})</p>
            <p><strong>IP адрес устройства:</strong> ${this.escapeHtml(this.device.ip || '—')}</p>
            <p><strong>Локация устройства:</strong> ${this.escapeHtml(this.device.location || '—')}</p>
          ` : `
            <p><strong>ID устройства:</strong> ${this.config.device_id}</p>
          `}
        </div>
        <div class="property-group">
          <h3>Временная информация</h3>
          <p><strong>Дата создания:</strong> ${createdAt}</p>
          <p><strong>Дата применения:</strong> ${appliedAt}</p>
          <p><strong>Статус:</strong> 
            <span class="config-status ${statusClass}">
              ${status}
            </span>
          </p>
        </div>
      </div>
    `;

        // Отображаем содержимое конфигурации
        const configContentPre = this.container.querySelector('#configContent');
        if (configContentPre) {
            configContentPre.textContent = this.config.content;
        }
    }

    private showError(message: string): void {
        const configInfoDiv = this.container.querySelector('#configInfo');
        if (configInfoDiv) {
            configInfoDiv.innerHTML = `<div class="error-message">${this.escapeHtml(message)}</div>`;
        }
    }

    private escapeHtml(str: string): string {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }
}