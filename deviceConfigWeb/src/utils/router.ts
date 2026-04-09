type RouteHandler = (params?: any) => void;

class Router {
    private routes: Map<string, RouteHandler> = new Map();
    private currentView: string = 'list';

    register(path: string, handler: RouteHandler): void {
        this.routes.set(path, handler);
    }

    navigate(path: string, params?: any): void {
        const handler = this.routes.get(path);
        if (handler) {
            handler(params);
            this.currentView = path;
            window.history.pushState({}, '', `#${path}`);
        }
    }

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

    start(): void {
        window.addEventListener('hashchange', () => this.handleRoute());
        this.handleRoute();
    }
}

export const router = new Router();