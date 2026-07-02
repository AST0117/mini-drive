import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DriveStateService } from '../../services/drive-state.service';
import { FolderService } from '../../services/folder.service';

@Component({
  selector: 'app-folder-tree',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div style="margin-top:16px">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
        <div style="font-size:11px;font-weight:600;color:#888;text-transform:uppercase;letter-spacing:0.05em">
          Folders
        </div>
        <button (click)="showInput=true"
          style="background:none;border:none;cursor:pointer;color:#1a73e8;font-size:20px;line-height:1;padding:0"
          title="New folder">+</button>
      </div>

      <!-- New folder input -->
      <div *ngIf="showInput" style="display:flex;gap:4px;margin-bottom:8px">
        <input [(ngModel)]="newName" placeholder="Folder name"
          (keyup.enter)="create()"
          (keyup.escape)="showInput=false;newName=''"
          autofocus
          style="flex:1;padding:5px 8px;border:1px solid #1a73e8;border-radius:5px;font-size:13px;outline:none">
        <button (click)="create()"
          style="padding:5px 8px;background:#1a73e8;color:white;border:none;border-radius:5px;cursor:pointer;font-size:13px">✓</button>
        <button (click)="showInput=false;newName=''"
          style="padding:5px 8px;background:#eee;border:none;border-radius:5px;cursor:pointer;font-size:13px">✕</button>
      </div>

      <!-- Root -->
      <div (click)="state.navigateToRoot()"
        style="padding:6px 8px;cursor:pointer;border-radius:6px;font-size:13px;display:flex;align-items:center;gap:6px"
        [style.background]="state.currentFolder() === null ? '#e8f0fe' : 'transparent'"
        [style.color]="state.currentFolder() === null ? '#1a73e8' : '#202124'"
        [style.fontWeight]="state.currentFolder() === null ? '600' : '400'">
        🏠 My Drive
      </div>

      <!-- Folder list -->
      <div *ngFor="let folder of state.folders()"
        (mouseenter)="folder._hover=true"
        (mouseleave)="folder._hover=false"
        style="position:relative">

        <div style="padding:6px 8px;cursor:pointer;border-radius:6px;font-size:13px;display:flex;align-items:center;gap:6px;justify-content:space-between"
          [style.background]="state.currentFolder()?.id === folder.id ? '#e8f0fe' : (folder._hover ? '#f3f4f6' : 'transparent')"
          [style.color]="state.currentFolder()?.id === folder.id ? '#1a73e8' : '#202124'">

          <!-- Rename input -->
          <input *ngIf="folder._renaming"
            [(ngModel)]="folder._newName"
            (keyup.enter)="confirmFolderRename(folder)"
            (keyup.escape)="cancelFolderRename(folder)"
            (blur)="confirmFolderRename(folder)"
            (click)="$event.stopPropagation()"
            autofocus
            style="flex:1;font-size:13px;border:1px solid #1a73e8;border-radius:4px;padding:2px 4px;outline:none">

          <!-- Folder name -->
          <span *ngIf="!folder._renaming"
            (click)="state.navigateToFolder(folder)"
            (dblclick)="startFolderRename(folder)"
            style="flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"
            title="Double-click to rename">
            📂 {{ folder.name }}
          </span>

          <!-- Hover actions -->
          <div *ngIf="folder._hover && !folder._renaming"
            style="display:flex;gap:2px;flex-shrink:0">
            <button (click)="$event.stopPropagation();startFolderRename(folder)"
              style="background:none;border:none;cursor:pointer;font-size:11px;padding:2px"
              title="Rename">✏️</button>
            <button (click)="$event.stopPropagation();deleteFolder(folder)"
              style="background:none;border:none;cursor:pointer;color:#ea4335;font-size:11px;padding:2px"
              title="Delete">✕</button>
          </div>
        </div>
      </div>

      <div *ngIf="state.folders().length === 0 && !showInput"
        style="color:#bbb;font-size:12px;padding:4px 8px">No folders yet</div>
    </div>
  `
})
export class FolderTreeComponent implements OnInit {
  showInput = false;
  newName = '';

  constructor(public state: DriveStateService, private folderService: FolderService) {}

  ngOnInit() { this.state.loadFolders(); }

  create() {
    if (!this.newName.trim()) return;
    this.state.createFolder(this.newName.trim()).subscribe({
      next: () => {
        this.state.loadFolders(this.state.currentFolder()?.id);
        this.newName = '';
        this.showInput = false;
      }
    });
  }

  deleteFolder(folder: any) {
    if (!confirm(`Delete folder "${folder.name}"?`)) return;
    this.state.deleteFolder(folder).subscribe({
      error: () => this.state.loadFolders()
    });
  }

  startFolderRename(folder: any) {
    folder._renaming = true;
    folder._newName = folder.name;
  }

  cancelFolderRename(folder: any) {
    folder._renaming = false;
    folder._newName = '';
  }

  confirmFolderRename(folder: any) {
    if (!folder._renaming) return;
    const newName = folder._newName?.trim();
    if (!newName || newName === folder.name) {
      this.cancelFolderRename(folder);
      return;
    }
    folder._renaming = false;
    const oldName = folder.name;
    folder.name = newName; // optimistic

    this.folderService.renameFolder(folder.id, newName).subscribe({
      next: (updated) => { folder.name = updated.name; },
      error: () => {
        folder.name = oldName; // rollback
        folder._renaming = true;
        folder._newName = newName;
      }
    });
  }
}
