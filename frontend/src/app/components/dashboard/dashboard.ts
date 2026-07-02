import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { DriveStateService } from '../../services/drive-state.service';
import { FileUploadComponent } from '../file-upload/file-upload';
import { FileListComponent } from '../file-list/file-list';
import { FolderTreeComponent } from '../folder-tree/folder-tree';
import { AuthService } from '../../services/auth.service';
import { FileService } from '../../services/file.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, FileUploadComponent, FileListComponent, FolderTreeComponent],
  templateUrl: './dashboard.html',
})
export class Dashboard implements OnInit {
  viewMode: 'grid' | 'list' = 'grid';

  constructor(
    public state: DriveStateService,
    private auth: AuthService,
    private fileService: FileService
  ) {}

  ngOnInit() {
    this.state.loadFiles();
    this.state.loadFolders();
    this.state.loadQuota();
  }

  onSearch(event: Event) {
    const q = (event.target as HTMLInputElement).value;
    this.state.setSearch(q);
  }

  onFileSelect(event: Event) {
    const files = (event.target as HTMLInputElement).files;
    if (!files) return;
    Array.from(files).forEach(file => {
      const folderId = this.state.currentFolder()?.id;
      this.fileService.uploadFile(file, folderId).subscribe({
        next: () => this.state.onUploaded()
      });
    });
    (event.target as HTMLInputElement).value = '';
  }

  onFileTrashed(file: any) {
    this.state.deleteFile(file).subscribe({
      error: () => this.state.loadFiles()
    });
  }

  onFileMove(event: { file: any; folderId: string }) {
    this.state.moveFileToFolder(event.file, event.folderId).subscribe({
      error: () => this.state.loadFiles()
    });
  }

  logout() { this.auth.logout(); }

  formatSize(bytes: number): string {
    if (!bytes) return '0 B';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    return (bytes / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
  }
}
