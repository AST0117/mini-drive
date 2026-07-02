import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { CollabService } from '../../services/collab.service';
import { PreviewComponent } from '../preview/preview';
import { SidebarComponent } from '../sidebar/sidebar';

@Component({
  selector: 'app-shared-with-me',
  standalone: true,
  imports: [CommonModule, RouterModule, PreviewComponent, SidebarComponent],
  template: `
    <app-preview *ngIf="previewFile" [file]="previewFile" (close)="previewFile=null"></app-preview>

    <div style="display:flex;height:100vh;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif">
      <app-sidebar active="shared"></app-sidebar>

      <main style="flex:1;padding:24px;overflow-y:auto">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:24px">
          <h1 style="font-size:20px;font-weight:600;color:#202124;margin:0">Shared with me</h1>
          <button (click)="collab.loadSharedWithMe(true)"
            style="padding:6px 14px;background:#f1f3f4;border:none;border-radius:6px;cursor:pointer;font-size:13px;color:#202124">
            🔄 Refresh
          </button>
        </div>

        <!-- Loading -->
        <div *ngIf="collab.loading()"
          style="display:flex;align-items:center;gap:12px;color:#5f6368;padding:40px;justify-content:center">
          <div style="width:20px;height:20px;border:2px solid #e8eaed;border-top-color:#1a73e8;border-radius:50%;animation:spin 0.8s linear infinite"></div>
          Loading shared files...
        </div>

        <!-- Empty -->
        <div *ngIf="!collab.loading() && collab.sharedFiles().length === 0"
          style="color:#5f6368;padding:60px;text-align:center">
          <div style="font-size:64px;margin-bottom:16px">👥</div>
          <div style="font-size:16px;font-weight:500;margin-bottom:8px">No files shared with you yet</div>
          <div style="font-size:13px">When someone shares a file with you, it will appear here</div>
        </div>

        <!-- Files grid -->
        <div *ngIf="!collab.loading() && collab.sharedFiles().length > 0"
          style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px">
          <div *ngFor="let item of collab.sharedFiles()"
            [style.boxShadow]="item._hover ? '0 2px 8px rgba(0,0,0,0.15)' : 'none'"
            (mouseenter)="item._hover=true"
            (mouseleave)="item._hover=false"
            style="border:1px solid #e8eaed;border-radius:12px;overflow:hidden;background:white;transition:box-shadow 0.2s">

            <div (click)="openPreview(item)"
              style="height:100px;display:flex;align-items:center;justify-content:center;background:#f8f9fa;cursor:pointer">
              <span style="font-size:40px">{{ getIcon(item) }}</span>
            </div>

            <div style="padding:12px">
              <div style="font-size:13px;font-weight:500;color:#202124;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"
                [title]="item.name">{{ item.name }}</div>
              <div style="font-size:11px;color:#5f6368;margin-top:4px">
                Shared by <strong>{{ item.owner_name || item.owner_email }}</strong>
              </div>
              <div style="display:inline-block;margin-top:6px;padding:2px 8px;border-radius:10px;font-size:11px;font-weight:500"
                [style.background]="item.permission === 'editor' ? '#e6f4ea' : '#e8f0fe'"
                [style.color]="item.permission === 'editor' ? '#34a853' : '#1a73e8'">
                {{ item.permission === 'editor' ? '✏️ Editor' : '👁 Viewer' }}
              </div>
            </div>

            <div style="padding:0 12px 12px;display:flex;gap:6px">
              <button (click)="download(item)"
                style="flex:1;padding:7px;background:#1a73e8;color:white;border:none;border-radius:6px;cursor:pointer;font-size:12px;font-weight:500">
                ⬇ Download
              </button>
              <button (click)="openPreview(item)"
                style="flex:1;padding:7px;background:#f1f3f4;color:#202124;border:none;border-radius:6px;cursor:pointer;font-size:12px;font-weight:500">
                👁 Preview
              </button>
            </div>
          </div>
        </div>

        <style>
          @keyframes spin { to { transform: rotate(360deg); } }
        </style>
      </main>
    </div>
  `
})
export class SharedWithMeComponent implements OnInit {
  previewFile: any = null;

  constructor(public collab: CollabService) {}

  ngOnInit() {
    // Always fetch fresh on page load
    this.collab.loadSharedWithMe(true);
  }

  openPreview(item: any) {
    this.previewFile = {
      id: item.file_id,
      name: item.name,
      content_type: item.content_type,
      size: item.size,
      _isShared: true
    };
  }

  download(item: any) {
    this.collab.downloadSharedFile(item.file_id).subscribe({
      next: (blob: Blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = item.name;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    });
  }

  getIcon(item: any): string {
    const t = item.content_type || '';
    if (t.startsWith('image/')) return '🖼️';
    if (t === 'application/pdf') return '📄';
    if (t.startsWith('text/')) return '📝';
    return '📦';
  }
}
