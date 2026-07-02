import { Component, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FileService } from '../../services/file.service';
import { DriveStateService } from '../../services/drive-state.service';

@Component({
  selector: 'app-file-upload',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      (dragover)="onDragOver($event)"
      (dragleave)="dragging=false"
      (drop)="onDrop($event)"
      (click)="input.click()"
      style="padding:20px 24px;text-align:center;cursor:pointer;border-radius:12px;margin-bottom:24px;transition:all 0.2s;border:2px dashed transparent"
      [style.border]="dragging ? '2px dashed #1a73e8' : '2px dashed #dadce0'"
      [style.background]="dragging ? '#e8f0fe' : '#f8f9fa'">
      <input #input type="file" multiple hidden (change)="onSelect($event)">
      <div style="font-size:13px;color:#5f6368">
        <span style="color:#1a73e8;font-weight:500">Click to upload</span> or drag and drop files here
      </div>
    </div>

    <!-- Upload progress -->
    <div *ngIf="uploads.length > 0" style="margin-bottom:16px;display:flex;flex-direction:column;gap:6px">
      <div *ngFor="let u of uploads"
        style="display:flex;align-items:center;gap:10px;padding:8px 12px;background:white;border:1px solid #e8eaed;border-radius:8px;font-size:13px">
        <span style="flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#202124">{{ u.name }}</span>
        <span *ngIf="u.done" style="color:#34a853;font-weight:500">✓ Done</span>
        <span *ngIf="u.error" style="color:#ea4335">✗ Failed</span>
        <span *ngIf="!u.done && !u.error" style="color:#1a73e8">Uploading...</span>
      </div>
    </div>
  `
})
export class FileUploadComponent {
  @Output() uploaded = new EventEmitter();
  dragging = false;
  uploads: { name: string; done: boolean; error: boolean }[] = [];

  constructor(private fs: FileService, private state: DriveStateService) {}

  onDragOver(e: DragEvent) { e.preventDefault(); this.dragging = true; }

  onDrop(e: DragEvent) {
    e.preventDefault(); this.dragging = false;
    Array.from(e.dataTransfer!.files).forEach(f => this.upload(f));
  }

  onSelect(e: Event) {
    Array.from((e.target as HTMLInputElement).files!).forEach(f => this.upload(f));
    (e.target as HTMLInputElement).value = '';
  }

  upload(file: File) {
    const entry = { name: file.name, done: false, error: false };
    this.uploads.push(entry);
    const folderId = this.state.currentFolder()?.id;
    this.fs.uploadFile(file, folderId).subscribe({
      next: () => {
        entry.done = true;
        this.uploaded.emit();
        setTimeout(() => { this.uploads = this.uploads.filter(u => u !== entry); }, 2000);
      },
      error: () => { entry.error = true; }
    });
  }
}
