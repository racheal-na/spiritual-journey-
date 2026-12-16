import { authApi } from '../api/client';
import type { User } from '../types/models';

class AuthStore {
  user: User | null = null;
  isLoading = true;
  private listeners = new Set<() => void>();

  get isAuthenticated(): boolean {
    return Boolean(this.user);
  }

  get isAdmin(): boolean {
    return this.user?.role === 'ADMIN';
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private notify(): void {
    this.listeners.forEach((fn) => fn());
  }

  async hydrate(): Promise<void> {
    const token = localStorage.getItem('accessToken');
    if (!token) {
      this.isLoading = false;
      this.notify();
      return;
    }
    try {
      this.user = await authApi.getMe();
    } catch {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      this.user = null;
    } finally {
      this.isLoading = false;
      this.notify();
    }
  }

  async login(email: string, password: string): Promise<User> {
    const res = await authApi.login({ email, password });
    localStorage.setItem('accessToken', res.accessToken);
    localStorage.setItem('refreshToken', res.refreshToken);
    this.user = res.user;
    this.notify();
    return res.user;
  }

  async register(data: { name: string; email: string; phone: string; password: string }): Promise<void> {
    const res = await authApi.register(data);
    localStorage.setItem('accessToken', res.accessToken);
    localStorage.setItem('refreshToken', res.refreshToken);
    this.user = res.user;
    this.notify();
  }

  logout(): void {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    authApi.logoutLocal();
    this.user = null;
    this.notify();
  }
}

export const authStore = new AuthStore();
