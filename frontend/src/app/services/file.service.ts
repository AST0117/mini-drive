import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, from, switchMap } from 'rxjs';

const API = 'https://verbose-happiness-x5xq6g655pqjc9qgp-8000.app.github.dev';

@Injectable({ providedIn: 'root' })
export class FileService {
  constructor(private http: HttpClient) {}

  listFiles(folderId?: string): Observable<any[]> {
    const params = folderId ? `?folder_id=${folderId}` : '';
    return this.http.get<any[]>(`${API}/files/${params}`);
  }

  listTrash(): Observable<any[]> {
    return this.http.get<any[]>(`${API}/files/trash`);
  }

  searchFiles(q: string): Observable<any[]> {
    return this.http.get<any[]>(`${API}/files/search?q=${encodeURIComponent(q)}`);
  }

  getQuota(): Observable<any> {
    return this.http.get(`${API}/files/quota`);
  }

  uploadFile(file: File, folderId?: string): Observable<any> {
    return from(this.toBase64(file)).pipe(
      switchMap(b64 => this.http.post(`${API}/files/upload-b64`, {
        filename: file.name,
        content_type: file.type || 'application/octet-stream',
        data: b64,
        folder_id: folderId || null
      }))
    );
  }

  private toBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        resolve(result.split(',')[1]);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  downloadFile(fileId: string): Observable<Blob> {
    return this.http.get(`${API}/files/${fileId}/download`, { responseType: 'blob' });
  }

  trashFile(fileId: string): Observable<any> {
    return this.http.delete(`${API}/files/${fileId}`);
  }

  restoreFile(fileId: string): Observable<any> {
    return this.http.post(`${API}/files/${fileId}/restore`, {});
  }

  shareFile(fileId: string): Observable<any> {
    return this.http.post(`${API}/files/${fileId}/share`, {});
  }

  renameFile(fileId: string, name: string): Observable<any> {
    return this.http.patch(`${API}/files/${fileId}/rename`, { name });
  }
}
