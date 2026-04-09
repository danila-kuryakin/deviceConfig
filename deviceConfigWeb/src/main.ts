import { DeviceList } from './components/DeviceList';
import { DeviceDetails } from './components/DeviceDetails';
import { CreateDevice } from './components/CreateDevice';
import { EditDevice } from './components/EditDevice';
import { ConfigDetails } from './components/ConfigDetails';
import { router } from './utils/router';

class App {
    private deviceList: DeviceList | null = null;
    private deviceDetails: DeviceDetails | null = null;
    private createDevice: CreateDevice | null = null;
    private editDevice: EditDevice | null = null;
    private configDetails: ConfigDetails | null = null;
    private currentDeviceId: number | null = null; // Сохраняем текущий deviceId

    constructor() {
        this.init();
    }

    private init(): void {
        router.register('list', () => this.showDeviceList());
        router.register('device', (params) => this.showDeviceDetails(params?.id));
        router.register('createDevice', () => this.showCreateDevice());
        router.register('editDevice', (params) => this.showEditDevice(params?.id));
        router.register('config', (params) => this.showConfigDetails(params?.id));

        router.start();
    }

    private showDeviceList(): void {
        const appContainer = document.getElementById('app');
        if (!appContainer) return;

        appContainer.innerHTML = '<div id="deviceListContainer"></div>';

        this.deviceList = new DeviceList(
            'deviceListContainer',
            (deviceId: number) => {
                this.currentDeviceId = deviceId;
                router.navigate('device', { id: deviceId });
            },
            () => {
                router.navigate('createDevice');
            }
        );
    }

    private async showDeviceDetails(deviceId?: string): Promise<void> {
        if (!deviceId) {
            router.navigate('list');
            return;
        }

        this.currentDeviceId = parseInt(deviceId);

        const appContainer = document.getElementById('app');
        if (!appContainer) return;

        appContainer.innerHTML = '<div id="deviceDetailsContainer"></div>';

        this.deviceDetails = new DeviceDetails(
            'deviceDetailsContainer',
            parseInt(deviceId),
            () => router.navigate('list'),
            (id: number) => router.navigate('editDevice', { id: id }),
            (configId: number) => router.navigate('config', { id: configId })
        );
    }

    private showCreateDevice(): void {
        const appContainer = document.getElementById('app');
        if (!appContainer) return;

        appContainer.innerHTML = '<div id="createDeviceContainer"></div>';

        this.createDevice = new CreateDevice(
            'createDeviceContainer',
            () => router.navigate('list')
        );
    }

    private showEditDevice(deviceId?: string): void {
        if (!deviceId) {
            router.navigate('list');
            return;
        }

        const appContainer = document.getElementById('app');
        if (!appContainer) return;

        appContainer.innerHTML = '<div id="editDeviceContainer"></div>';

        this.editDevice = new EditDevice(
            'editDeviceContainer',
            parseInt(deviceId),
            () => router.navigate('device', { id: deviceId })
        );
    }

    private showConfigDetails(configId?: string): void {
        if (!configId) {
            router.navigate('list');
            return;
        }

        const appContainer = document.getElementById('app');
        if (!appContainer) return;

        appContainer.innerHTML = '<div id="configDetailsContainer"></div>';

        this.configDetails = new ConfigDetails(
            'configDetailsContainer',
            parseInt(configId),
            () => {
                // Возвращаемся к устройству, если есть сохраненный deviceId
                if (this.currentDeviceId) {
                    router.navigate('device', { id: this.currentDeviceId });
                } else {
                    router.navigate('list');
                }
            }
        );
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new App();
});