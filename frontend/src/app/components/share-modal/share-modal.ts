import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CollabService } from '../../services/collab.service';

@Component({
  selector: 'app-share-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <!-- Backdrop -->
    <div (click)="close.emit()"
      style="position:fixed;inset:0;background:rgba(0,0,0,0.5);z-index:9999;display:flex;align-items:center;justify-content:center;padding:24px">

      <div (click)="$event.stopPropagation()"
        style="background:white;border-radius:12px;width:100%;max-width:480px;box-shadow:0 8px 32px rgba(0,0,0,0.2);overflow:hidden">

        <!-- Header -->
        <div style="padding:20px 24px;border-bottom:1px solid #e8eaed;display:flex;align-items:center;justify-content:space-between">
          <div>
            <div style="font-size:16px;font-weight:600;color:#202124">Share file</div>
            <div style="font-size:12px;color:#5f6368;margin-top:2px">{{ file.name }}</div>
          </div>
          <button (click)="close.emit()"
            style="background:none;border:none;cursor:pointer;color:#5f6368;font-size:20px;padding:4px">✕</button>
        </div>

        <!-- Add people -->
        <div style="padding:20px 24px">
          <div style="font-size:13px;font-weight:500;color:#202124;margin-bottom:10px">Add people</div>
          <div style="display:flex;gap:8px;margin-bottom:8px">
            <input [(ngModel)]="email" type="email" placeholder="Enter email address"
              (keyup.enter)="share()"
              style="flex:1;padding:10px 14px;border:1px solid #dadce0;border-radius:8px;font-size:14px;outline:none"
              (focus)="$event.target.style.borderColor='#1a73e8'"
              (blur)="$event.target.style.borderColor='#dadce0'">
            <select [(ngModel)]="permission"
              style="padding:10px;border:1px solid #dadce0;border-radius:8px;font-size:14px;cursor:pointer;outline:none">
              <option value="viewer">👁 Viewer</option>
              <option value="editor">✏️ Editor</option>
            </select>
          </div>

          <div *ngIf="error" style="color:#ea4335;font-size:13px;margin-bottom:8px">{{ error }}</div>
          <div *ngIf="success" style="color:#34a853;font-size:13px;margin-bottom:8px">{{ success }}</div>

          <button (click)="share()" [disabled]="sharing || !email"
            style="padding:10px 20px;background:#1a73e8;color:white;border:none;border-radius:8px;cursor:pointer;font-size:14px;font-weight:500"
            [style.opacity]="sharing || !email ? '0.6' : '1'">
            {{ sharing ? 'Sharing...' : 'Share' }}
          </button>
        </div>

        <!-- People with access -->
        <div style="padding:0 24px 20px">
          <div style="font-size:13px;font-weight:500;color:#202124;margin-bottom:10px">
            People with access
          </div>

          <div *ngIf="loadingShares" style="color:#888;font-size:13px">Loading...</div>

          <div *ngIf="!loadingShares && shares.length === 0"
            style="color:#5f6368;font-size:13px;padding:12px;background:#f8f9fa;border-radius:8px;text-align:center">
            Not shared with anyone yet
          </div>

          <div *ngFor="let s of shares"
            style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-radius:8px;margin-bottom:6px;background:#f8f9fa">
            <div style="display:flex;align-items:center;gap:10px">
              <div style="width:32px;height:32px;border-radius:50%;background:#1a73e8;color:white;display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:600">
                {{ s.name?.charAt(0)?.toUpperCase() || s.email?.charAt(0)?.toUpperCase() }}
              </div>
              <div>
                <div style="font-size:13px;font-weight:500;color:#202124">{{ s.name || s.email }}</div>
                <div style="font-size:11px;color:#5f6368">{{ s.email }}</div>
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:6px">
              <select [value]="s.permission"
                (change)="updatePermission(s, $event)"
                style="padding:4px 8px;border:1px solid #dadce0;border-radius:6px;font-size:12px;cursor:pointer">
                <option value="viewer">👁 Viewer</option>
                <option value="editor">✏️ Editor</option>
              </select>
              <button (click)="revokeAccess(s)"
                style="padding:4px 8px;background:#ea4335;color:white;border:none;border-radius:6px;cursor:pointer;font-size:12px">
                Remove
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class ShareModalComponent implements OnInit {
  @Input() file: any;
  @Output() close = new EventEmitter();

  email = '';
  permission = 'viewer';
  sharing = false;
  error = '';
  success = '';
  shares: any[] = [];
  loadingShares = true;

  constructor(private collab: CollabService) {}

  ngOnInit() { this.loadShares(); }

  loadShares() {
    this.loadingShares = true;
    this.collab.getFileShares(this.file.id).subscribe({
      next: (s) => { this.shares = s; this.loadingShares = false; },
      error: () => { this.loadingShares = false; }
    });
  }

  share() {
    if (!this.email.trim()) return;
    this.sharing = true;
    this.error = '';
    this.success = '';
    this.collab.shareWithUser(this.file.id, this.email.trim(), this.permission).subscribe({
      next: (res) => {
        this.sharing = false;
        this.success = res.message;
        this.email = '';
        this.loadShares();
        setTimeout(() => this.success = '', 3000);
      },
      error: (e) => {
        this.sharing = false;
        this.error = e.error?.detail || 'Failed to share file';
      }
    });
  }

  updatePermission(share: any, event: Event) {
    const permission = (event.target as HTMLSelectElement).value;
    this.collab.updatePermission(share.share_id, permission).subscribe({
      next: () => { share.permission = permission; }
    });
  }

  revokeAccess(share: any) {
    this.collab.revokeShare(share.share_id).subscribe({
      next: () => { this.shares = this.shares.filter(s => s.share_id !== share.share_id); }
    });
  }
}
