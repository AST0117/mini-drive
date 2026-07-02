import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';

const API = 'https://verbose-happiness-x5xq6g655pqjc9qgp-8000.app.github.dev';

@Injectable({ providedIn: 'root' })
export class ActivityService {
  private _logs = signal<any[]>([]);
  private _loading = signal(false);
  private _loaded = signal(false);

  logs = computed(() => this._logs());
  loading = computed(() => this._loading());

  constructor(private http: HttpClient) {}

  load(force = false) {
    if (this._loaded() && !force) return;
    this._loading.set(true);
    this.http.get<any[]>(`${API}/activity/?limit=50`).subscribe({
      next: (l) => {
        this._logs.set(l);
        this._loading.set(false);
        this._loaded.set(true);
      },
      error: () => this._loading.set(false)
    });
  }

  // Call after any file action to keep log fresh
  invalidate() { this._loaded.set(false); }
}
