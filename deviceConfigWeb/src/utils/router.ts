
/**
 * Тип функции-обработчика маршрута
 * @param params - параметры маршрута (извлекаются из URL)
 */
type RouteHandler = (params?: any) => void;

/**
 * Класс роутера
 * Управляет маршрутами и навигацией в приложении
 */
class Router {
    private routes: Map<string, RouteHandler> = new Map();
    private currentView: string = 'list';

    /**
     * Регистрация нового маршрута
     * @param path - путь маршрута (например, 'list', 'device', 'createDevice')
     * @param handler - функция, которая будет вызвана при переходе на этот маршрут
     *
     * @example
     * router.register('device', (params) => showDevice(params.id));
     */
    register(path: string, handler: RouteHandler): void {
        this.routes.set(path, handler);
    }

    /**
     * Навигация к указанному маршруту
     * @param path - путь маршрута
     * @param params - параметры для передачи в обработчик (опционально)
     *
     * @example
     * router.navigate('device', { id: 123 });
     * URL станет: #device?id=123
     */
    navigate(path: string, params?: any): void {
        const handler = this.routes.get(path);
        if (handler) {
            handler(params);
            this.currentView = path;
            window.history.pushState({}, '', `#${path}`);
        }
    }

    /**
     * Обработка текущего URL
     * Извлекает путь и параметры из hash и вызывает соответствующий обработчик
     */
    handleRoute(): void {
        const hash = window.location.hash.slice(1) || 'list';
        const [path, queryString] = hash.split('?');
        const params = new URLSearchParams(queryString);

        const handler = this.routes.get(path);
        if (handler) {
            const paramObj: any = {};
            params.forEach((value, key) => {
                paramObj[key] = value;
            });
            handler(paramObj);
        }
    }

    /**
     * Запуск роутера
     * Начинает слушать изменения hash в URL
     * Обрабатывает текущий маршрут при старте
     */
    start(): void {
        window.addEventListener('hashchange', () => this.handleRoute());
        this.handleRoute();
    }
}

/**
 * Экспортируем единственный экземпляр роутера (синглтон)
 * Используем export const, чтобы во всем приложении был один роутер
 */
export const router = new Router();