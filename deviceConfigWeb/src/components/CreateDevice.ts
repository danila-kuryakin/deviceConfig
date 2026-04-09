import { apiClient } from '../api/client';
import type { CreateDeviceDto } from '../types';

export class CreateDevice {
    private container: HTMLElement;
    private onBack: () => void;

    constructor(containerId: string, onBack: () => void) {
        const element = document.getElementById(containerId);
        if (!element) {
            throw new Error(`Container with id "${containerId}" not found`);
        }
        this.container = element;
        this.onBack = onBack;
        this.render();
    }

    private render(): void {
        this.container.innerHTML = `
      <div class="create-device">
        <button class="back-btn" id="backBtn">← Назад к списку</button>
        
        <div class="create-device-form">
          <h2>Создание нового устройства</h2>
          
          <form id="createDeviceForm">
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
              <label for="ip_address">IP адрес:</label>
              <input 
                type="text" 
                id="ip_address" 
                name="ip_address" 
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
                <input type="checkbox" id="is_active" name="is_active" checked />
                Активно
              </label>
            </div>

            <div class="form-buttons">
              <button type="button" class="cancel-btn" id="cancelBtn">Отмена</button>
              <button type="submit" class="save-btn">Сохранить</button>
            </div>
          </form>
        </div>
      </div>
    `;

        this.attachEventListeners();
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

        const form = this.container.querySelector('#createDeviceForm');
        form?.addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.createDevice();
        });
    }

    // Валидация IP адреса
    private isValidIp(ip: string): boolean {
        // Регулярное выражение для проверки IPv4
        const ipPattern = /^(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
        return ipPattern.test(ip);
    }

    private async createDevice(): Promise<void> {
        const hostnameInput = this.container.querySelector('#hostname') as HTMLInputElement;
        const ipAddressInput = this.container.querySelector('#ip_address') as HTMLInputElement;
        const locationInput = this.container.querySelector('#location') as HTMLInputElement;
        const isActiveCheckbox = this.container.querySelector('#is_active') as HTMLInputElement;

        const hostname = hostnameInput.value.trim();
        const ipAddress = ipAddressInput.value.trim();
        const location = locationInput.value.trim();
        const isActive = isActiveCheckbox.checked;

        // Очищаем предыдущие ошибки
        this.clearErrors();

        // Валидация полей
        if (!hostname) {
            this.showFieldError('hostname', 'Введите hostname');
            return;
        }

        if (!ipAddress) {
            this.showFieldError('ip_address', 'Введите IP адрес');
            return;
        }

        // Проверка формата IP адреса
        if (!this.isValidIp(ipAddress)) {
            this.showFieldError('ip_address', 'Неверный формат IP адреса. Пример: 192.168.1.1');
            return;
        }

        if (!location) {
            this.showFieldError('location', 'Введите локацию');
            return;
        }

        const deviceData: CreateDeviceDto = {
            hostname: hostname,
            ip: ipAddress,
            location: location,
            is_active: isActive
        };

        console.log('📝 Создание устройства:', deviceData);

        try {
            const newDevice = await apiClient.createDevice(deviceData);
            console.log('✅ Устройство создано:', newDevice);
            this.onBack();
        } catch (error) {
            console.error('❌ Ошибка при создании устройства:', error);
            this.showError('Ошибка при создании устройства:' + error);
        }
    }

    private clearErrors(): void {
        // Удаляем все сообщения об ошибках
        const errorMessages = this.container.querySelectorAll('.error-message-field');
        errorMessages.forEach(msg => msg.remove());

        // Убираем классы ошибок с полей
        const inputs = this.container.querySelectorAll('input');
        inputs.forEach(input => {
            input.classList.remove('input-error');
        });
    }

    private showFieldError(fieldId: string, message: string): void {
        const field = this.container.querySelector(`#${fieldId}`) as HTMLInputElement;
        if (field) {
            field.classList.add('input-error');

            // Удаляем существующую ошибку для этого поля
            const existingError = field.parentElement?.querySelector('.error-message-field');
            if (existingError) {
                existingError.remove();
            }

            // Добавляем новую ошибку
            const errorDiv = document.createElement('div');
            errorDiv.className = 'error-message-field';
            errorDiv.style.color = '#dc3545';
            errorDiv.style.fontSize = '12px';
            errorDiv.style.marginTop = '5px';
            errorDiv.textContent = message;
            field.parentElement?.appendChild(errorDiv);

            // Фокусируемся на поле с ошибкой
            field.focus();
        }
    }

    private showError(message: string): void {
        const form = this.container.querySelector('#createDeviceForm');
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
}