import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

const API = 'https://verbose-happiness-x5xq6g655pqjc9qgp-8000.app.github.dev';

@Injectable({ providedIn: 'root' })
export class CollabService {
  // Cache shared files in a signal so navigating back is instant
  private _sharedFiles = signal<any[]>([]);
  private _loaded = signal(false);
  private _loading = signal(false);

  sharedFiles = computed(() => this._sharedFiles());
  loading = computed(() => this._loading());
  loaded = computed(() => this._loaded());

  constructor(private http: HttpClient) {}

  loadSharedWithMe(force = false) {
    if (this._loaded() && !force) return; // already cached
    this._loading.set(true);
    this.http.get<any[]>(`${API}/collab/shared-with-me`).subscribe({
      next: (f) => {
        this._sharedFiles.set(f);
        this._loading.set(false);
        this._loaded.set(true);
      },
      error: () => this._loading.set(false)
    });
  }

  // Call after sharing a file so cache refreshes
  invalidateSharedCache() {
    this._loaded.set(false);
  }

  shareWithUser(fileId: string, email: string, permission: string): Observable<any> {
    return this.http.post(`${API}/collab/share`, { file_id: fileId, email, permission });
  }

  getFileShares(fileId: string): Observable<any[]> {
    return this.http.get<any[]>(`${API}/collab/file/${fileId}/shares`);
  }

  updatePermission(shareId: string, permission: string): Observable<any> {
    return this.http.patch(`${API}/collab/share/${shareId}`, { permission });
  }

  revokeShare(shareId: string): Observable<any> {
    return this.http.delete(`${API}/collab/share/${shareId}`);
  }

  getSharedWithMe(): Observable<any[]> {
    return this.http.get<any[]>(`${API}/collab/shared-with-me`);
  }

  downloadSharedFile(fileId: string): Observable<Blob> {
    return this.http.get(`${API}/collab/shared-file/${fileId}/download`, {
      responseType: 'blob'
    });
  }
}
