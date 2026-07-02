import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

const API = 'https://verbose-happiness-x5xq6g655pqjc9qgp-8000.app.github.dev';

@Injectable({ providedIn: 'root' })
export class FolderService {
  constructor(private http: HttpClient) {}

  listFolders(parentId?: string): Observable<any[]> {
    const params = parentId ? `?parent_id=${parentId}` : '';
    return this.http.get<any[]>(`${API}/folders/${params}`);
  }

  createFolder(name: string, parentId?: string): Observable<any> {
    return this.http.post(`${API}/folders/`, { name, parent_id: parentId || null });
  }

  deleteFolder(folderId: string): Observable<any> {
    return this.http.delete(`${API}/folders/${folderId}`);
  }

  moveFileToFolder(folderId: string, fileId: string): Observable<any> {
    return this.http.patch(`${API}/folders/${folderId}/move-file/${fileId}`, {});
  }

  moveFileToRoot(fileId: string): Observable<any> {
    return this.http.patch(`${API}/folders/root/move-file/${fileId}`, {});
  }

  renameFolder(folderId: string, name: string): Observable<any> {
    return this.http.patch(`${API}/folders/${folderId}/rename`, { name });
  }
}
