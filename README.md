# 📦 Mini Drive — Cloud File Storage Platform

A full-stack cloud storage application inspired by Google Drive, built with Angular, FastAPI, PostgreSQL, and MinIO.

![Mini Drive](https://img.shields.io/badge/Angular-17+-red?logo=angular)
![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-green?logo=fastapi)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-blue?logo=postgresql)
![MinIO](https://img.shields.io/badge/MinIO-S3-orange?logo=minio)

---

## ✨ Features

| Feature | Description |
|---|---|
| 🔐 Auth | JWT-based register/login with bcrypt passwords and auto token refresh |
| 📁 File Upload | Drag-and-drop or click-to-upload with real-time progress indicators |
| 📂 Folders | Create, navigate, and nest folders with breadcrumb navigation |
| 👁 Preview | Inline preview for images, PDFs, and text files via modal |
| ⬇ Download | Secure file downloads proxied through FastAPI |
| 🔍 Search | Instant debounced search across all files |
| 🔗 Sharing | Share files with specific users with Viewer/Editor permissions |
| 👥 Shared With Me | Dedicated page for files shared by other users |
| 🗑 Trash | Soft delete with restore functionality |
| ✏️ Rename | Inline double-click rename for files and folders |
| 📊 Storage Quota | Visual quota bar with per-type breakdown (images, docs, video) |
| 📋 Activity Log | Timeline of recent uploads, shares, renames, deletes |
| ⊞ Grid / ☰ List | Toggle between grid card view and compact list view |

---

## 🏗 Tech Stack

### Frontend
- **Angular 17+** (standalone components, signals, lazy loading)
- RxJS for reactive state management with debounced search
- Angular HTTP interceptors for JWT auth

### Backend
- **FastAPI** (Python 3.12) with async endpoints
- **SQLAlchemy** ORM with **Alembic** migrations
- **PostgreSQL 15** for relational data
- **MinIO** (S3-compatible) for file blob storage
- **Redis** (session cache, future rate limiting)
- **bcrypt** for password hashing
- **python-jose** for JWT tokens

### Infrastructure
- **Docker Compose** for local services (PostgreSQL, MinIO, Redis)
- GitHub Codespaces for cloud development
- Uvicorn (h11) ASGI server

---

## 🚀 Getting Started

### Prerequisites
- GitHub Codespaces (recommended) or Docker + Node 18+ + Python 3.12

### 1. Clone and open in Codespaces
```bash
git clone https://github.com/AST0117/mini-drive.git
```
Open in GitHub Codespaces or locally.

### 2. Start infrastructure services
```bash
docker compose up -d
```

### 3. Start the backend
```bash
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000 --host 0.0.0.0 --http h11
```

### 4. Start the frontend
```bash
cd frontend
npm install
ng serve --host 0.0.0.0 --port 4200
```

### 5. Open the app
Visit `http://localhost:4200` — register an account and start uploading!

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/register` | Register new user |
| POST | `/auth/login` | Login, returns JWT |
| GET | `/files/` | List files in current folder |
| POST | `/files/upload-b64` | Upload file (base64) |
| GET | `/files/{id}/download` | Download file (streamed) |
| DELETE | `/files/{id}` | Move to trash |
| POST | `/files/{id}/restore` | Restore from trash |
| PATCH | `/files/{id}/rename` | Rename file |
| GET | `/files/search?q=` | Full-text search |
| GET | `/files/quota` | Storage quota + breakdown |
| GET | `/folders/` | List folders |
| POST | `/folders/` | Create folder |
| POST | `/collab/share` | Share file with user |
| GET | `/collab/shared-with-me` | Files shared with me |
| GET | `/activity/` | Activity log |

---

## 🧠 Architecture Highlights

- **Signals-based state** — `DriveStateService` uses Angular signals for instant UI updates without zone.js change detection overhead
- **Optimistic UI** — Delete and restore update the UI instantly, with rollback on error
- **Proxy downloads** — All file downloads go through FastAPI → MinIO, avoiding CORS issues
- **Base64 uploads** — Files are base64-encoded before sending as JSON, bypassing HTTP/2 multipart issues in Codespaces
- **Debounced search** — RxJS `debounceTime` + `switchMap` cancels stale search requests
- **JWT interceptor** — Single Angular HTTP interceptor attaches tokens and handles 401 auto-logout

---

## 📸 Screenshots

> Upload files, organize into folders, preview inline, share with teammates, track activity — all in one place.

---




