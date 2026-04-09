import { apiClient } from '../api/client';
import type { Device, CreateDeviceDto } from '../types';

export class EditDevice {
    private container: HTMLElement;
    private deviceId: number;
    private device: Device | null = null;
    private onBack: () => void;

    constructor(containerId: string, deviceId: number, onBack: () => void) {
        const element = document.getElementById(containerId);
        if (!element) {
            throw new Error(`Container with id "${containerId}" not found`);
        }
        this.container = element;
        this.deviceId = deviceId;
        this.onBack = onBack;
        this.init();
    }

    private async init(): Promise<void> {
        this.render();
        await this.loadDeviceInfo();
    }

    private async loadDeviceInfo(): Promise<void> {
        try {
            const response = await apiClient.getDevices({ page: 1, limit: 100 });
            this.device = response.devices.find(d => d.id === this.deviceId) || null;

            if (this.device) {
                this.renderDeviceInfo();
                this.fillForm();
            } else {
                this.showError('Устройство не найдено');
            }
        } catch (error) {
            console.error('Failed to load device:', error);
            this.showError('Ошибка загрузки информации об устройстве');
        }
    }

    private render(): void {
        this.container.innerHTML = `
      <div class="edit-device">
        <button class="back-btn" id="backBtn">← Назад к устройству</button>
        
        <div class="edit-device-form">
          <h2>Редактирование устройства</h2>
          
          <div class="device-info" id="deviceInfo">
            <div class="loading">Загрузка информации об устройстве...</div>
          </div>

          <form id="editDeviceForm">
            <div class="form-group">
              <label for="hostname">Hostname:</label>
              <input 
                type="text" 
                id="hostname" 
                name="hostname" 
                required 
                placeholder="например: router-001"
              />
            </div>

            <div class="form-group">
              <label for="ip">IP адрес:</label>
              <input 
                type="text" 
                id="ip" 
                name="ip" 
                required 
                placeholder="например: 192.168.1.1"
              />
              <small class="hint">Формат: xxx.xxx.xxx.xxx (0-255)</small>
            </div>

            <div class="form-group">
              <label for="location">Локация:</label>
              <input 
                type="text" 
                id="location" 
                name="location" 
                required 
                placeholder="например: Москва, офис 1"
              />
            </div>

            <div class="form-group">
              <label for="is_active">
                <input type="checkbox" id="is_active" name="is_active" />
                Активно
              </label>
            </div>

            <div class="form-buttons">
              <button type="button" class="cancel-btn" id="cancelBtn">Отмена</button>
              <button type="submit" class="save-btn">Сохранить изменения</button>
            </div>
          </form>
        </div>
      </div>
    `;

        this.attachEventListeners();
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

    private fillForm(): void {
        if (!this.device) return;

        const hostnameInput = this.container.querySelector('#hostname') as HTMLInputElement;
        const ipInput = this.container.querySelector('#ip') as HTMLInputElement;
        const locationInput = this.container.querySelector('#location') as HTMLInputElement;
        const isActiveCheckbox = this.container.querySelector('#is_active') as HTMLInputElement;

        if (hostnameInput) hostnameInput.value = this.device.hostname;
        if (ipInput) ipInput.value = this.device.ip;
        if (locationInput) locationInput.value = this.device.location || '';
        if (isActiveCheckbox) isActiveCheckbox.checked = this.device.is_active;
    }

    private attachEventListeners(): void {
        const backBtn = this.container.querySelector('#backBtn');
        backBtn?.addEventListener('click', () => {
            this.onBack();
        });

        const cancelBtn = this.container.querySelector('#cancelBtn');
        cancelBtn?.addEventListener('click', () => {
            this.onBack();
        });

        const form = this.container.querySelector('#editDeviceForm');
        form?.addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.updateDevice();
        });
    }

    private isValidIp(ip: string): boolean {
        const ipPattern = /^(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
        return ipPattern.test(ip);
    }

    private async updateDevice(): Promise<void> {
        const hostnameInput = this.container.querySelector('#hostname') as HTMLInputElement;
        const ipInput = this.container.querySelector('#ip') as HTMLInputElement;
        const locationInput = this.container.querySelector('#location') as HTMLInputElement;
        const isActiveCheckbox = this.container.querySelector('#is_active') as HTMLInputElement;

        const hostname = hostnameInput.value.trim();
        const ip = ipInput.value.trim();
        const location = locationInput.value.trim();
        const isActive = isActiveCheckbox.checked;

        this.clearErrors();

        if (!hostname) {
            this.showFieldError('hostname', 'Введите hostname');
            return;
        }

        if (!ip) {
            this.showFieldError('ip', 'Введите IP адрес');
            return;
        }

        if (!this.isValidIp(ip)) {
            this.showFieldError('ip', 'Неверный формат IP адреса. Пример: 192.168.1.1');
            return;
        }

        if (!location) {
            this.showFieldError('location', 'Введите локацию');
            return;
        }

        const deviceData: CreateDeviceDto = {
            hostname: hostname,
            ip: ip,
            location: location,
            is_active: isActive
        };

        console.log('📝 Обновление устройства ID:', this.deviceId, deviceData);

        try {
            await apiClient.updateDevice(this.deviceId, deviceData);
            
            // Не закрываем форму, показываем сообщение об успехе
            this.showSuccess('Устройство успешно обновлено!');

            // Через 2 секунды возвращаемся назад
            setTimeout(() => {
                this.onBack();
            }, 2000);
        } catch (error) {
            console.error('❌ Ошибка при обновлении устройства:', error);
            this.showError('Ошибка при обновлении устройства: ' + (error || 'Неизвестная ошибка'));
        }
    }

    private clearErrors(): void {
        const errorMessages = this.container.querySelectorAll('.error-message-field');
        errorMessages.forEach(msg => msg.remove());

        const inputs = this.container.querySelectorAll('input');
        inputs.forEach(input => {
            input.classList.remove('input-error');
        });
    }

    private showFieldError(fieldId: string, message: string): void {
        const field = this.container.querySelector(`#${fieldId}`) as HTMLInputElement;
        if (field) {
            field.classList.add('input-error');

            const existingError = field.parentElement?.querySelector('.error-message-field');
            if (existingError) {
                existingError.remove();
            }

            const errorDiv = document.createElement('div');
            errorDiv.className = 'error-message-field';
            errorDiv.style.color = '#dc3545';
            errorDiv.style.fontSize = '12px';
            errorDiv.style.marginTop = '5px';
            errorDiv.textContent = message;
            field.parentElement?.appendChild(errorDiv);

            field.focus();
        }
    }

    private showError(message: string): void {
        const form = this.container.querySelector('#editDeviceForm');
        if (form) {
            const existingError = form.querySelector('.form-error');
            if (existingError) {
                existingError.remove();
            }
            const errorDiv = document.createElement('div');
            errorDiv.className = 'form-error';
            errorDiv.style.color = '#dc3545';
            errorDiv.style.marginBottom = '15px';
            errorDiv.style.padding = '10px';
            errorDiv.style.backgroundColor = '#f8d7da';
            errorDiv.style.borderRadius = '4px';
            errorDiv.style.border = '1px solid #f5c6cb';
            errorDiv.textContent = message;
            form.insertBefore(errorDiv, form.firstChild);

            setTimeout(() => {
                errorDiv.remove();
            }, 5000);
        }
    }

    private showSuccess(message: string): void {
        const form = this.container.querySelector('#editDeviceForm');
        if (form) {
            const existingSuccess = form.querySelector('.form-success');
            if (existingSuccess) {
                existingSuccess.remove();
            }
            const successDiv = document.createElement('div');
            successDiv.className = 'form-success';
            successDiv.style.color = '#155724';
            successDiv.style.marginBottom = '15px';
            successDiv.style.padding = '10px';
            successDiv.style.backgroundColor = '#d4edda';
            successDiv.style.borderRadius = '4px';
            successDiv.style.border = '1px solid #c3e6cb';
            successDiv.textContent = message;
            form.insertBefore(successDiv, form.firstChild);

            setTimeout(() => {
                successDiv.remove();
            }, 2000);
        }
    }

    private escapeHtml(str: string): string {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }
}