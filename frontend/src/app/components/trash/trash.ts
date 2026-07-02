import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { DriveStateService } from '../../services/drive-state.service';
import { SidebarComponent } from '../sidebar/sidebar';

@Component({
  selector: 'app-trash',
  standalone: true,
  imports: [CommonModule, RouterModule, SidebarComponent],
  template: `
    <div style="display:flex;height:100vh;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif">
      <app-sidebar active="trash"></app-sidebar>

      <main style="flex:1;padding:24px;overflow-y:auto">
        <h1 style="font-size:20px;font-weight:600;color:#202124;margin:0 0 24px">Trash</h1>

        <div *ngIf="state.trashLoading()" style="color:#888;padding:20px;text-align:center">Loading...</div>

        <div *ngIf="!state.trashLoading() && state.trash().length === 0"
          style="color:#5f6368;padding:60px;text-align:center">
          <div style="font-size:64px;margin-bottom:16px">🗑️</div>
          <div style="font-size:16px;font-weight:500">Trash is empty</div>
        </div>

        <div *ngFor="let file of state.trash()"
          style="display:flex;align-items:center;justify-content:space-between;
                 padding:12px 16px;border:1px solid #eee;border-radius:8px;margin-bottom:8px;background:white">
          <div style="display:flex;align-items:center;gap:10px">
            <span style="font-size:20px">{{ getIcon(file) }}</span>
            <div>
              <div style="font-weight:500;font-size:14px">{{ file.name }}</div>
              <div style="font-size:12px;color:#5f6368">{{ file.content_type }}</div>
            </div>
          </div>
          <button (click)="restore(file)" [disabled]="file._restoring"
            style="padding:7px 16px;background:#1a73e8;color:white;border:none;border-radius:6px;cursor:pointer;font-size:13px"
            [style.opacity]="file._restoring ? '0.6' : '1'">
            {{ file._restoring ? 'Restoring...' : '↩ Restore' }}
          </button>
        </div>
      </main>
    </div>
  `
})
export class TrashComponent implements OnInit {
  constructor(public state: DriveStateService) {}

  ngOnInit() {
    if (this.state.trash().length === 0) {
      this.state.loadTrash();
    }
  }

  restore(file: any) {
    file._restoring = true;
    this.state.restoreFile(file).subscribe({
      error: () => { file._restoring = false; this.state.loadTrash(); }
    });
  }

  getIcon(file: any): string {
    const t = file.content_type || '';
    if (t.startsWith('image/')) return '🖼️';
    if (t === 'application/pdf') return '📄';
    if (t.startsWith('text/')) return '📝';
    return '📦';
  }
}
