import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { DriveStateService } from '../../services/drive-state.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <aside style="width:240px;background:#f8f9fa;padding:16px;border-right:1px solid #e8eaed;display:flex;flex-direction:column;flex-shrink:0;min-height:100vh">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:24px;padding:4px 8px">
        <span style="font-size:28px">📦</span>
        <span style="font-size:20px;font-weight:700;color:#202124">Mini Drive</span>
      </div>

      <nav style="display:flex;flex-direction:column;gap:2px">
        <a routerLink="/dashboard"
          style="display:flex;align-items:center;gap:12px;padding:10px 12px;text-decoration:none;border-radius:24px;font-size:14px"
          [style.background]="active==='drive' ? '#e8f0fe' : 'transparent'"
          [style.color]="active==='drive' ? '#1a73e8' : '#202124'"
          [style.fontWeight]="active==='drive' ? '600' : '400'">
          <span>🏠</span> My Drive
        </a>
        <a routerLink="/shared"
          style="display:flex;align-items:center;gap:12px;padding:10px 12px;text-decoration:none;border-radius:24px;font-size:14px"
          [style.background]="active==='shared' ? '#e8f0fe' : 'transparent'"
          [style.color]="active==='shared' ? '#1a73e8' : '#202124'"
          [style.fontWeight]="active==='shared' ? '600' : '400'">
          <span>👥</span> Shared with me
        </a>
        <a routerLink="/activity"
          style="display:flex;align-items:center;gap:12px;padding:10px 12px;text-decoration:none;border-radius:24px;font-size:14px"
          [style.background]="active==='activity' ? '#e8f0fe' : 'transparent'"
          [style.color]="active==='activity' ? '#1a73e8' : '#202124'"
          [style.fontWeight]="active==='activity' ? '600' : '400'">
          <span>📋</span> Activity
        </a>
        <a routerLink="/trash"
          style="display:flex;align-items:center;gap:12px;padding:10px 12px;text-decoration:none;border-radius:24px;font-size:14px"
          [style.background]="active==='trash' ? '#e8f0fe' : 'transparent'"
          [style.color]="active==='trash' ? '#1a73e8' : '#202124'"
          [style.fontWeight]="active==='trash' ? '600' : '400'">
          <span>🗑️</span> Trash
        </a>
      </nav>

      <div style="flex:1"></div>

      <!-- Storage quota -->
      <div *ngIf="state.quota()"
        style="margin-bottom:16px;padding:12px;background:white;border-radius:12px;border:1px solid #e8eaed">
        <div style="font-size:12px;font-weight:600;color:#202124;margin-bottom:8px">Storage</div>
        <div style="height:6px;background:#e8eaed;border-radius:3px;margin-bottom:8px;overflow:hidden">
          <div style="height:100%;border-radius:3px;transition:width 0.5s"
            [style.width]="(state.quota()?.percent ?? 0) + '%'"
            [style.background]="(state.quota()?.percent ?? 0) > 90 ? '#ea4335' : (state.quota()?.percent ?? 0) > 70 ? '#fbbc04' : '#1a73e8'">
          </div>
        </div>
        <div style="font-size:12px;color:#5f6368;margin-bottom:6px">
          <strong style="color:#202124">{{ formatSize(state.quota()?.used ?? 0) }}</strong>
          of {{ formatSize(state.quota()?.quota ?? 0) }} used
        </div>
        <div style="display:flex;flex-direction:column;gap:3px">
          <div *ngIf="(state.quota()?.breakdown?.images ?? 0) > 0"
            style="display:flex;justify-content:space-between;font-size:11px;color:#5f6368">
            <span>🖼️ Images</span><span>{{ formatSize(state.quota()?.breakdown?.images ?? 0) }}</span>
          </div>
          <div *ngIf="(state.quota()?.breakdown?.documents ?? 0) > 0"
            style="display:flex;justify-content:space-between;font-size:11px;color:#5f6368">
            <span>📄 Documents</span><span>{{ formatSize(state.quota()?.breakdown?.documents ?? 0) }}</span>
          </div>
          <div *ngIf="(state.quota()?.breakdown?.videos ?? 0) > 0"
            style="display:flex;justify-content:space-between;font-size:11px;color:#5f6368">
            <span>🎬 Videos</span><span>{{ formatSize(state.quota()?.breakdown?.videos ?? 0) }}</span>
          </div>
          <div *ngIf="(state.quota()?.breakdown?.other ?? 0) > 0"
            style="display:flex;justify-content:space-between;font-size:11px;color:#5f6368">
            <span>📦 Other</span><span>{{ formatSize(state.quota()?.breakdown?.other ?? 0) }}</span>
          </div>
        </div>
        <div style="font-size:11px;color:#9aa0a6;margin-top:8px;padding-top:8px;border-top:1px solid #f1f3f4">
          {{ state.quota()?.file_count ?? 0 }} file(s) stored
        </div>
      </div>

      <div style="padding-top:8px;border-top:1px solid #e8eaed">
        <button (click)="auth.logout()"
          style="width:100%;padding:8px;background:none;border:none;cursor:pointer;color:#5f6368;font-size:13px;text-align:left;border-radius:6px">
          👤 Sign out
        </button>
      </div>
    </aside>
  `
})
export class SidebarComponent implements OnInit {
  @Input() active: 'drive' | 'shared' | 'activity' | 'trash' = 'drive';

  constructor(public auth: AuthService, public state: DriveStateService) {}

  ngOnInit() { this.state.loadQuota(); }

  formatSize(bytes: number): string {
    if (!bytes) return '0 B';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    return (bytes / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
  }
}
