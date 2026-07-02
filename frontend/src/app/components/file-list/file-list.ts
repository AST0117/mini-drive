import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FileService } from '../../services/file.service';
import { PreviewComponent } from '../preview/preview';
import { ShareModalComponent } from '../share-modal/share-modal';

@Component({
  selector: 'app-file-list',
  standalone: true,
  imports: [CommonModule, FormsModule, PreviewComponent, ShareModalComponent],
  template: `
    <app-preview *ngIf="previewFile" [file]="previewFile" (close)="previewFile=null"></app-preview>
    <app-share-modal *ngIf="shareFile" [file]="shareFile" (close)="shareFile=null"></app-share-modal>

    <div *ngIf="files.length === 0"
      style="color:#5f6368;padding:60px 40px;text-align:center">
      <div style="font-size:64px;margin-bottom:16px">📂</div>
      <div style="font-size:16px;font-weight:500;margin-bottom:8px">No files here</div>
      <div style="font-size:13px">Upload files using the button above</div>
    </div>

    <!-- GRID VIEW -->
    <div *ngIf="files.length > 0 && viewMode === 'grid'"
      style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:12px">
      <div *ngFor="let file of files"
        [style.boxShadow]="file._hover ? '0 2px 8px rgba(0,0,0,0.15)' : 'none'"
        (mouseenter)="file._hover=true"
        (mouseleave)="file._hover=false"
        style="border:1px solid #e8eaed;border-radius:12px;overflow:hidden;cursor:pointer;transition:box-shadow 0.2s;background:white;position:relative">

        <div (click)="previewFile=file"
          style="height:100px;display:flex;align-items:center;justify-content:center;background:#f8f9fa">
          <span style="font-size:40px">{{ getIcon(file) }}</span>
        </div>

        <div style="padding:10px">
          <!-- Inline rename input -->
          <input *ngIf="file._renaming"
            [(ngModel)]="file._newName"
            (keyup.enter)="confirmRename(file)"
            (keyup.escape)="cancelRename(file)"
            (blur)="confirmRename(file)"
            (click)="$event.stopPropagation()"
            autofocus
            style="width:100%;font-size:12px;font-weight:500;border:1px solid #1a73e8;border-radius:4px;padding:2px 4px;outline:none;box-sizing:border-box">

          <!-- Filename — double click to rename -->
          <div *ngIf="!file._renaming"
            (dblclick)="startRename(file)"
            [title]="'Double-click to rename: ' + file.name"
            style="font-size:12px;font-weight:500;color:#202124;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:text">
            {{ file.name }}
          </div>
          <div style="font-size:11px;color:#5f6368;margin-top:2px">{{ formatSize(file.size) }}</div>
        </div>

        <div *ngIf="file._hover && !file._renaming"
          style="position:absolute;top:6px;right:6px;display:flex;gap:4px">
          <button (click)="$event.stopPropagation();startRename(file)"
            style="width:28px;height:28px;background:white;border:1px solid #dadce0;border-radius:50%;cursor:pointer;font-size:12px;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 3px rgba(0,0,0,0.2)"
            title="Rename">✏️</button>
          <button (click)="$event.stopPropagation();download(file)"
            style="width:28px;height:28px;background:white;border:1px solid #dadce0;border-radius:50%;cursor:pointer;font-size:12px;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 3px rgba(0,0,0,0.2)"
            title="Download">⬇</button>
          <button (click)="$event.stopPropagation();shareFile=file"
            style="width:28px;height:28px;background:white;border:1px solid #dadce0;border-radius:50%;cursor:pointer;font-size:12px;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 3px rgba(0,0,0,0.2)"
            title="Share">🔗</button>
          <button (click)="$event.stopPropagation();onTrash.emit(file)"
            style="width:28px;height:28px;background:white;border:1px solid #dadce0;border-radius:50%;cursor:pointer;font-size:12px;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 3px rgba(0,0,0,0.2)"
            title="Delete">🗑</button>
        </div>
      </div>
    </div>

    <!-- LIST VIEW -->
    <div *ngIf="files.length > 0 && viewMode === 'list'">
      <div style="display:grid;grid-template-columns:1fr 100px 120px 180px;border-bottom:1px solid #e8eaed;padding:8px 12px;font-size:12px;color:#5f6368;font-weight:500">
        <span>Name</span><span>Size</span><span>Type</span><span>Actions</span>
      </div>
      <div *ngFor="let file of files"
        [style.background]="file._hover ? '#f8f9fa' : 'transparent'"
        (mouseenter)="file._hover=true"
        (mouseleave)="file._hover=false"
        style="display:grid;grid-template-columns:1fr 100px 120px 180px;padding:8px 12px;border-bottom:1px solid #f1f3f4;align-items:center;border-radius:8px">

        <div style="display:flex;align-items:center;gap:10px;min-width:0">
          <span style="font-size:20px;flex-shrink:0">{{ getIcon(file) }}</span>

          <!-- Inline rename input -->
          <input *ngIf="file._renaming"
            [(ngModel)]="file._newName"
            (keyup.enter)="confirmRename(file)"
            (keyup.escape)="cancelRename(file)"
            (blur)="confirmRename(file)"
            autofocus
            style="flex:1;font-size:14px;border:1px solid #1a73e8;border-radius:4px;padding:3px 6px;outline:none">

          <!-- Filename -->
          <span *ngIf="!file._renaming"
            (click)="previewFile=file"
            (dblclick)="startRename(file)"
            [title]="'Double-click to rename'"
            style="font-size:14px;color:#202124;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:500">
            {{ file.name }}
          </span>
        </div>

        <span style="font-size:13px;color:#5f6368">{{ formatSize(file.size) }}</span>
        <span style="font-size:11px;color:#5f6368;overflow:hidden;text-overflow:ellipsis">{{ file.content_type }}</span>

        <div style="display:flex;gap:4px">
          <button (click)="startRename(file)"
            style="padding:4px 8px;background:#f1f3f4;color:#202124;border:none;border-radius:4px;cursor:pointer;font-size:11px"
            title="Rename">✏️</button>
          <button (click)="download(file)"
            style="padding:4px 8px;background:#1a73e8;color:white;border:none;border-radius:4px;cursor:pointer;font-size:11px">⬇</button>
          <button (click)="shareFile=file"
            style="padding:4px 8px;background:#0891b2;color:white;border:none;border-radius:4px;cursor:pointer;font-size:11px">🔗</button>
          <select *ngIf="folders.length > 0" (change)="moveFile(file, $event)"
            style="padding:4px;border:1px solid #dadce0;border-radius:4px;font-size:11px;cursor:pointer;max-width:70px">
            <option value="">Move</option>
            <option value="root">🏠 Root</option>
            <option *ngFor="let f of folders" [value]="f.id">📂 {{ f.name }}</option>
          </select>
          <button (click)="onTrash.emit(file)"
            style="padding:4px 8px;background:#ea4335;color:white;border:none;border-radius:4px;cursor:pointer;font-size:11px">🗑</button>
        </div>
      </div>
    </div>
  `
})
export class FileListComponent {
  @Input() files: any[] = [];
  @Input() folders: any[] = [];
  @Input() viewMode: 'grid' | 'list' = 'grid';
  @Output() onTrash = new EventEmitter<any>();
  @Output() onMove = new EventEmitter<{ file: any; folderId: string }>();
  @Output() onRenamed = new EventEmitter<any>();

  previewFile: any = null;
  shareFile: any = null;

  constructor(private fileService: FileService) {}

  startRename(file: any) {
    file._renaming = true;
    file._newName = file.name;
  }

  cancelRename(file: any) {
    file._renaming = false;
    file._newName = '';
  }

  confirmRename(file: any) {
    if (!file._renaming) return;
    const newName = file._newName?.trim();
    if (!newName || newName === file.name) {
      this.cancelRename(file);
      return;
    }
    file._renaming = false;
    const oldName = file.name;
    file.name = newName; // optimistic update

    this.fileService.renameFile(file.id, newName).subscribe({
      next: (updated) => {
        file.name = updated.name;
        this.onRenamed.emit(file);
      },
      error: () => {
        file.name = oldName; // rollback
        file._renaming = true;
        file._newName = newName;
      }
    });
  }

  moveFile(file: any, event: Event) {
    const folderId = (event.target as HTMLSelectElement).value;
    if (!folderId) return;
    (event.target as HTMLSelectElement).value = '';
    this.onMove.emit({ file, folderId });
  }

  getIcon(file: any): string {
    const t = file.content_type || '';
    const n = file.name?.toLowerCase() || '';
    if (t.startsWith('image/')) return '🖼️';
    if (t === 'application/pdf') return '📄';
    if (t.startsWith('text/') || t === 'application/json') return '📝';
    if (n.endsWith('.zip') || n.endsWith('.tar')) return '🗜️';
    if (n.endsWith('.mp4') || n.endsWith('.mov')) return '🎬';
    if (n.endsWith('.mp3') || n.endsWith('.wav')) return '🎵';
    if (n.endsWith('.xls') || n.endsWith('.xlsx')) return '📊';
    if (n.endsWith('.doc') || n.endsWith('.docx')) return '📃';
    return '📦';
  }

  download(file: any) {
    file._downloading = true;
    this.fileService.downloadFile(file.id).subscribe({
      next: (blob: Blob) => {
        file._downloading = false;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = file.name;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      },
      error: () => { file._downloading = false; }
    });
  }

  formatSize(bytes: number): string {
    if (!bytes) return '—';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }
}
