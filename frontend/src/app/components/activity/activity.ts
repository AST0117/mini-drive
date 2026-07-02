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
          <button (click)="activityService.load(true)"
            style="padding:6px 14px;background:#f1f3f4;border:none;border-radius:6px;cursor:pointer;font-size:13px">
            🔄 Refresh
          </button>
        </div>

        <div *ngIf="activityService.loading()"
          style="display:flex;align-items:center;gap:12px;color:#5f6368;padding:40px;justify-content:center">
          <div style="width:20px;height:20px;border:2px solid #e8eaed;border-top-color:#1a73e8;border-radius:50%;animation:spin 0.8s linear infinite"></div>
          Loading...
        </div>

        <div *ngIf="!activityService.loading() && activityService.logs().length === 0"
          style="color:#5f6368;padding:60px;text-align:center">
          <div style="font-size:64px;margin-bottom:16px">📋</div>
          <div style="font-size:16px;font-weight:500">No activity yet</div>
          <div style="font-size:13px;margin-top:8px">Upload, share, or rename files to see activity here</div>
        </div>

        <div *ngIf="!activityService.loading() && activityService.logs().length > 0"
          style="max-width:680px">
          <div *ngFor="let log of activityService.logs(); let i = index"
            style="display:flex;gap:16px;margin-bottom:4px">

            <div style="display:flex;flex-direction:column;align-items:center;flex-shrink:0">
              <div style="width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:16px;flex-shrink:0"
                [style.background]="getColor(log.action).bg">
                {{ getIcon(log.action) }}
              </div>
              <div *ngIf="i < activityService.logs().length - 1"
                style="width:2px;flex:1;background:#e8eaed;margin:4px 0;min-height:16px">
              </div>
            </div>

            <div style="flex:1;padding-bottom:16px">
              <div style="display:flex;align-items:baseline;justify-content:space-between;gap:8px">
                <div>
                  <span style="font-size:14px;font-weight:500;color:#202124">{{ getLabel(log.action) }}</span>
                  <span *ngIf="log.file_name"
                    style="font-size:14px;color:#1a73e8;margin-left:4px;font-weight:500">
                    "{{ log.file_name }}"
                  </span>
                </div>
                <span style="font-size:12px;color:#9aa0a6;white-space:nowrap;flex-shrink:0">
                  {{ formatTime(log.created_at) }}
                </span>
              </div>
              <div *ngIf="log.detail" style="font-size:12px;color:#5f6368;margin-top:2px">
                {{ log.detail }}
              </div>
            </div>
          </div>
        </div>

        <style>@keyframes spin { to { transform: rotate(360deg); } }</style>
      </main>
    </div>
  `
})
export class ActivityComponent implements OnInit {
  constructor(public activityService: ActivityService) {}

  ngOnInit() {
    // Always fetch fresh when page loads
    this.activityService.load(true);
  }

  getIcon(action: string): string {
    const m: any = { upload:'⬆️', download:'⬇️', delete:'🗑️', share:'🔗', rename:'✏️', restore:'↩️' };
    return m[action] || '📋';
  }

  getLabel(action: string): string {
    const m: any = { upload:'Uploaded', download:'Downloaded', delete:'Moved to trash', share:'Shared', rename:'Renamed', restore:'Restored' };
    return m[action] || action;
  }

  getColor(action: string): { bg: string } {
    const m: any = {
      upload:   { bg: '#e6f4ea' },
      download: { bg: '#e8f0fe' },
      delete:   { bg: '#fce8e6' },
      share:    { bg: '#fef7e0' },
      rename:   { bg: '#f3e8fd' },
      restore:  { bg: '#e8f0fe' }
    };
    return m[action] || { bg: '#f1f3f4' };
  }

  formatTime(dateStr: string): string {
    const date = new Date(dateStr);
    const diff = Math.floor((Date.now() - date.getTime()) / 1000);
    if (diff < 60) return 'just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return date.toLocaleDateString();
  }
}
