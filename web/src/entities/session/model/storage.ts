const STORAGE_KEY = 'igaming-demo.userId';

export function readStoredUserId(): string | null {
  return localStorage.getItem(STORAGE_KEY);
}

export function writeStoredUserId(userId: string) {
  localStorage.setItem(STORAGE_KEY, userId);
}

export function clearStoredUserId() {
  localStorage.removeItem(STORAGE_KEY);
}
