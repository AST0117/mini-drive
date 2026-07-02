import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FileService } from '../../services/file.service';
import { DomSanitizer, SafeUrl, SafeResourceUrl } from '@angular/platform-browser';

@Component({
  selector: 'app-preview',
  standalone: true,
  imports: [CommonModule],
  template: `
    <!-- Backdrop -->
    <div (click)="close.emit()"
      style="position:fixed;inset:0;background:rgba(0,0,0,0.6);z-index:1000;display:flex;align-items:center;justify-content:center;padding:24px">

      <!-- Modal -->
      <div (click)="$event.stopPropagation()"
        style="background:white;border-radius:12px;width:100%;max-width:860px;max-height:90vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,0.3)">

        <!-- Header -->
        <div style="display:flex;align-items:center;justify-content:space-between;padding:16px 20px;border-bottom:1px solid #eee">
          <div style="display:flex;align-items:center;gap:10px">
            <span style="font-size:20px">{{ fileIcon }}</span>
            <div>
              <div style="font-weight:600;font-size:15px">{{ file.name }}</div>
              <div style="font-size:12px;color:#888">{{ file.content_type }} · {{ formatSize(file.size) }}</div>
            </div>
          </div>
          <div style="display:flex;gap:8px">
            <button (click)="download()"
              style="padding:7px 14px;background:#4f46e5;color:white;border:none;border-radius:6px;cursor:pointer;font-size:13px">
              ⬇ Download
            </button>
            <button (click)="close.emit()"
              style="padding:7px 14px;background:#f3f4f6;color:#333;border:none;border-radius:6px;cursor:pointer;font-size:13px">
              ✕ Close
            </button>
          </div>
        </div>

        <!-- Preview area -->
        <div style="flex:1;overflow:auto;padding:20px;display:flex;align-items:center;justify-content:center;min-height:300px;background:#f9fafb">

          <!-- Loading -->
          <div *ngIf="loading" style="color:#888;text-align:center">
            <div style="font-size:32px;margin-bottom:8px">⏳</div>
            <div>Loading preview...</div>
          </div>

          <!-- Error -->
          <div *ngIf="error && !loading" style="color:#cc0000;text-align:center">
            <div style="font-size:32px;margin-bottom:8px">❌</div>
            <div>{{ error }}</div>
          </div>

          <!-- Image preview -->
          <img *ngIf="!loading && !error && isImage"
            [src]="blobUrl"
            [alt]="file.name"
            style="max-width:100%;max-height:65vh;object-fit:contain;border-radius:6px;box-shadow:0 2px 12px rgba(0,0,0,0.1)">

          <!-- PDF preview -->
          <iframe *ngIf="!loading && !error && isPdf"
            [src]="safePdfUrl"
            style="width:100%;height:65vh;border:none;border-radius:6px"
            title="PDF Preview">
          </iframe>

          <!-- Text / code preview -->
          <pre *ngIf="!loading && !error && isText"
            style="width:100%;max-height:65vh;overflow:auto;background:#1e1e2e;color:#cdd6f4;padding:20px;border-radius:8px;font-size:13px;line-height:1.6;font-family:monospace;text-align:left;white-space:pre-wrap;word-break:break-word">{{ textContent }}</pre>

          <!-- Unsupported -->
          <div *ngIf="!loading && !error && !isImage && !isPdf && !isText"
            style="text-align:center;color:#888">
            <div style="font-size:48px;margin-bottom:12px">{{ fileIcon }}</div>
            <div style="font-weight:500;margin-bottom:8px">Preview not available</div>
            <div style="font-size:13px;margin-bottom:16px">{{ file.content_type }}</div>
            <button (click)="download()"
              style="padding:10px 20px;background:#4f46e5;color:white;border:none;border-radius:6px;cursor:pointer">
              ⬇ Download to view
            </button>
          </div>
        </div>
      </div>
    </div>
  `
})
export class PreviewComponent implements OnInit {
  @Input() file: any;
  @Input() isShared = false;
  @Output() close = new EventEmitter();

  loading = true;
  error = '';
  blobUrl: SafeUrl = '';
  safePdfUrl: SafeResourceUrl = '';
  textContent = '';

  get isImage() { return this.file?.content_type?.startsWith('image/'); }
  get isPdf()   { return this.file?.content_type === 'application/pdf'; }
  get isText()  {
    const t = this.file?.content_type || '';
    return t.startsWith('text/') || t === 'application/json'
        || t === 'application/javascript' || t === 'application/xml';
  }

  get fileIcon() {
    if (this.isImage) return '🖼️';
    if (this.isPdf)   return '📄';
    if (this.isText)  return '📝';
    const name = this.file?.name?.toLowerCase() || '';
    if (name.endsWith('.zip') || name.endsWith('.tar') || name.endsWith('.gz')) return '🗜️';
    if (name.endsWith('.mp4') || name.endsWith('.mov') || name.endsWith('.avi')) return '🎬';
    if (name.endsWith('.mp3') || name.endsWith('.wav')) return '🎵';
    if (name.endsWith('.xls') || name.endsWith('.xlsx')) return '📊';
    if (name.endsWith('.doc') || name.endsWith('.docx')) return '📃';
    return '📦';
  }

  constructor(private fileService: FileService, private sanitizer: DomSanitizer) {}

  ngOnInit() {
    this.loadPreview();
  }

  loadPreview() {
    if (!this.isImage && !this.isPdf && !this.isText) {
      this.loading = false;
      return;
    }

    this.fileService.downloadFile(this.file.id).subscribe({
      next: (blob: Blob) => {
        this.loading = false;

        if (this.isImage) {
          const url = URL.createObjectURL(blob);
          this.blobUrl = this.sanitizer.bypassSecurityTrustUrl(url);
        }

        else if (this.isPdf) {
          const url = URL.createObjectURL(blob);
          this.safePdfUrl = this.sanitizer.bypassSecurityTrustResourceUrl(url);
        }

        else if (this.isText) {
          const reader = new FileReader();
          reader.onload = (e) => {
            this.textContent = e.target?.result as string;
          };
          reader.readAsText(blob);
        }
      },
      error: (e) => {
        this.loading = false;
        this.error = 'Could not load preview: ' + (e.message || 'Unknown error');
      }
    });
  }

  download() {
    this.fileService.downloadFile(this.file.id).subscribe({
      next: (blob: Blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = this.file.name;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    });
  }

  formatSize(bytes: number): string {
    if (!bytes) return '—';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }
}
