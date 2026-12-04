export class LocalStorageService {
    public static getItem(key: string): any {
        const item = localStorage.getItem(key);
        return item ? JSON.parse(item) : null;
    }

    public static setItem(key: string, value: any): void {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (error: any) {
            if (error.name === 'QuotaExceededError') {
                // TODO
            }
        }
    }

    public static removeItem(key: string): void {
        localStorage.removeItem(key);
    }
}
