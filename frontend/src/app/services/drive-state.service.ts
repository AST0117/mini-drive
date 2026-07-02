import { Injectable, signal, computed } from '@angular/core';
import { FileService } from './file.service';
import { FolderService } from './folder.service';
import { debounceTime, distinctUntilChanged, Subject, switchMap } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class DriveStateService {
  private _files = signal<any[]>([]);
  private _trash = signal<any[]>([]);
  private _folders = signal<any[]>([]);
  private _currentFolder = signal<any>(null);
  private _breadcrumbs = signal<any[]>([]);
  private _loading = signal(false);
  private _trashLoading = signal(false);
  private _searchQuery = signal('');
  private _searchResults = signal<any[]>([]);
  private _searching = signal(false);
  private _quota = signal<any>(null);

  private search$ = new Subject<string>();

  files = computed(() => this._files());
  trash = computed(() => this._trash());
  folders = computed(() => this._folders());
  currentFolder = computed(() => this._currentFolder());
  breadcrumbs = computed(() => this._breadcrumbs());
  loading = computed(() => this._loading());
  trashLoading = computed(() => this._trashLoading());
  searchQuery = computed(() => this._searchQuery());
  searchResults = computed(() => this._searchResults());
  searching = computed(() => this._searching());
  isSearching = computed(() => this._searchQuery().length > 0);
  quota = computed(() => this._quota());

  constructor(private fileService: FileService, private folderService: FolderService) {
    this.search$.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(q => {
        if (!q.trim()) {
          this._searchResults.set([]);
          this._searching.set(false);
          return [];
        }
        this._searching.set(true);
        return this.fileService.searchFiles(q);
      })
    ).subscribe({
      next: (results: any) => {
        this._searchResults.set(results || []);
        this._searching.set(false);
      },
      error: () => this._searching.set(false)
    });
  }

  setSearch(q: string) {
    this._searchQuery.set(q);
    this.search$.next(q);
  }

  clearSearch() {
    this._searchQuery.set('');
    this._searchResults.set([]);
    this._searching.set(false);
  }

  loadFiles(folderId?: string) {
    this._loading.set(true);
    this.fileService.listFiles(folderId).subscribe({
      next: (f) => { this._files.set(f); this._loading.set(false); },
      error: () => this._loading.set(false)
    });
  }

  loadFolders(parentId?: string) {
    this.folderService.listFolders(parentId).subscribe({
      next: (f) => this._folders.set(f),
      error: () => {}
    });
  }

  loadTrash() {
    this._trashLoading.set(true);
    this.fileService.listTrash().subscribe({
      next: (f) => { this._trash.set(f); this._trashLoading.set(false); },
      error: () => this._trashLoading.set(false)
    });
  }

  loadQuota() {
    this.fileService.getQuota().subscribe({
      next: (q) => this._quota.set(q),
      error: () => {}
    });
  }

  navigateToFolder(folder: any) {
    this.clearSearch();
    this._currentFolder.set(folder);
    const crumbs = this._breadcrumbs();
    const idx = crumbs.findIndex(c => c.id === folder.id);
    if (idx === -1) {
      this._breadcrumbs.update(b => [...b, folder]);
    } else {
      this._breadcrumbs.set(crumbs.slice(0, idx + 1));
    }
    this.loadFiles(folder.id);
    this.loadFolders(folder.id);
  }

  navigateToRoot() {
    this.clearSearch();
    this._currentFolder.set(null);
    this._breadcrumbs.set([]);
    this.loadFiles();
    this.loadFolders();
  }

  createFolder(name: string) {
    const parentId = this._currentFolder()?.id;
    return this.folderService.createFolder(name, parentId);
  }

  deleteFolder(folder: any) {
    this._folders.update(f => f.filter(x => x.id !== folder.id));
    return this.folderService.deleteFolder(folder.id);
  }

  moveFileToFolder(file: any, folderId: string) {
    this._files.update(files => files.filter(f => f.id !== file.id));
    if (folderId === 'root') {
      return this.folderService.moveFileToRoot(file.id);
    }
    return this.folderService.moveFileToFolder(folderId, file.id);
  }

  deleteFile(file: any) {
    this._files.update(files => files.filter(f => f.id !== file.id));
    this._searchResults.update(r => r.filter(f => f.id !== file.id));
    this._trash.update(trash => [{ ...file, status: 'trashed' }, ...trash]);
    this.loadQuota(); // refresh quota after delete
    return this.fileService.trashFile(file.id);
  }

  restoreFile(file: any) {
    this._trash.update(trash => trash.filter(f => f.id !== file.id));
    this._files.update(files => [{ ...file, status: 'active' }, ...files]);
    this.loadQuota();
    return this.fileService.restoreFile(file.id);
  }

  onUploaded() {
    this.loadFiles(this._currentFolder()?.id);
    this.loadQuota(); // refresh quota after upload
  }
}
