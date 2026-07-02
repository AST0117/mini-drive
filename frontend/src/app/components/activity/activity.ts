import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ActivityService } from '../../services/activity.service';
import { SidebarComponent } from '../sidebar/sidebar';

@Component({
  selector: 'app-activity',
  standalone: true,
  imports: [CommonModule, RouterModule, SidebarComponent],
  template: `
    <div style="display:flex;height:100vh;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif">
      <app-sidebar active="activity"></app-sidebar>

      <main style="flex:1;padding:24px;overflow-y:auto">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:24px">
          <h1 style="font-size:20px;font-weight:600;color:#202124;margin:0">Activity</h1>
          <button (click)="load()"
            style="padding:6px 14px;background:#f1f3f4;border:none;border-radius:6px;cursor:pointer;font-size:13px">
            🔄 Refresh
          </button>
        </div>

        <div *ngIf="loading"
          style="display:flex;align-items:center;gap:12px;color:#5f6368;padding:40px;justify-content:center">
          <div style="width:20px;height:20px;border:2px solid #e8eaed;border-top-color:#1a73e8;border-radius:50%;animation:spin 0.8s linear infinite"></div>
          Loading activity...
        </div>

        <div *ngIf="!loading && logs.length === 0"
          style="color:#5f6368;padding:60px;text-align:center">
          <div style="font-size:64px;margin-bottom:16px">📋</div>
          <div style="font-size:16px;font-weight:500">No activity yet</div>
          <div style="font-size:13px;margin-top:8px">Your file activity will appear here</div>
        </div>

        <!-- Activity timeline -->
        <div *ngIf="!loading && logs.length > 0"
          style="max-width:680px">
          <div *ngFor="let log of logs; let i = index"
            style="display:flex;gap:16px;margin-bottom:4px">

            <!-- Timeline line -->
            <div style="display:flex;flex-direction:column;align-items:center;flex-shrink:0">
              <div style="width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:16px;flex-shrink:0"
                [style.background]="getActionColor(log.action).bg"
                [style.color]="getActionColor(log.action).color">
                {{ getActionIcon(log.action) }}
              </div>
              <div *ngIf="i < logs.length - 1"
                style="width:2px;flex:1;background:#e8eaed;margin:4px 0;min-height:16px">
              </div>
            </div>

            <!-- Content -->
            <div style="flex:1;padding-bottom:16px">
              <div style="display:flex;align-items:baseline;justify-content:space-between;gap:8px">
                <div>
                  <span style="font-size:14px;font-weight:500;color:#202124">
                    {{ getActionLabel(log.action) }}
                  </span>
                  <span *ngIf="log.file_name"
                    style="font-size:14px;color:#1a73e8;margin-left:4px;font-weight:500">
                    "{{ log.file_name }}"
                  </span>
                </div>
                <span style="font-size:12px;color:#9aa0a6;white-space:nowrap;flex-shrink:0">
                  {{ formatTime(log.created_at) }}
                </span>
              </div>
              <div *ngIf="log.detail"
                style="font-size:12px;color:#5f6368;margin-top:2px">
                {{ log.detail }}
              </div>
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
export class ActivityComponent implements OnInit {
  logs: any[] = [];
  loading = true;

  constructor(private activityService: ActivityService) {}

  ngOnInit() { this.load(); }

  load() {
    this.loading = true;
    this.activityService.getActivity().subscribe({
      next: (l) => { this.logs = l; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }

  getActionIcon(action: string): string {
    const icons: any = {
      upload: '⬆️', download: '⬇️', delete: '🗑️',
      share: '🔗', rename: '✏️', restore: '↩️'
    };
    return icons[action] || '📋';
  }

  getActionLabel(action: string): string {
    const labels: any = {
      upload: 'Uploaded', download: 'Downloaded', delete: 'Moved to trash',
      share: 'Shared', rename: 'Renamed', restore: 'Restored'
    };
    return labels[action] || action;
  }

  getActionColor(action: string): { bg: string; color: string } {
    const colors: any = {
      upload:   { bg: '#e6f4ea', color: '#34a853' },
      download: { bg: '#e8f0fe', color: '#1a73e8' },
      delete:   { bg: '#fce8e6', color: '#ea4335' },
      share:    { bg: '#fef7e0', color: '#f29900' },
      rename:   { bg: '#f3e8fd', color: '#9c27b0' },
      restore:  { bg: '#e8f0fe', color: '#1a73e8' }
    };
    return colors[action] || { bg: '#f1f3f4', color: '#5f6368' };
  }

  formatTime(dateStr: string): string {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = Math.floor((now.getTime() - date.getTime()) / 1000);
    if (diff < 60) return 'just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
    return date.toLocaleDateString();
  }
}
