<div align="center">

# ▶ FlipPlay Web Frontend

**Antarmuka Katalog Media Digital & Creator Studio berbasis Vanilla JavaScript**

![HTML5](https://img.shields.io/badge/HTML5-Semantic-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-Responsive%20UI-1572B6?style=flat-square&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-Vanilla%20ES6%2B-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![API](https://img.shields.io/badge/Backend-FlipPlay%20Laravel%20API-E85D26?style=flat-square)
![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?style=flat-square&logo=vercel&logoColor=white)
![Mobile Ready](https://img.shields.io/badge/Responsive-Desktop%20%7C%20Tablet%20%7C%20Mobile-22C55E?style=flat-square)

*Frontend statis tanpa framework yang terintegrasi penuh dengan FlipPlay REST API — dilengkapi `apiFetch()` terpusat, Autentikasi JWT, UI adaptif berbasis Role, Zero-Flash Route Guard, Upload Cover `FormData`, dan desain responsif.*

**[▶ Buka Live Website](https://front.studenthub.my.id)** • **[🌐 Live API](https://flipplay-api.cgk.apps.skalo.cloud/api/media)** • **[⚙️ Backend Repository](https://github.com/NaufalArkaan/flipplay-api)**

</div>

---

## Live Deployment

| Layanan | Platform | URL |
| :--- | :--- | :--- |
| **Live Web App (Custom Domain)** | Vercel | [https://front.studenthub.my.id](https://front.studenthub.my.id) |
| **Vercel Default URL** | Vercel | [https://flipplay-frontend.vercel.app](https://flipplay-frontend.vercel.app) |
| **Backend REST API** | Skalo Cloud (Jakarta) | `https://flipplay-api.cgk.apps.skalo.cloud/api` |

---

## Ringkasan & Fitur UI

**FlipPlay Frontend** dirancang dengan tema gelap editorial (*Neutral Carbon & Warm Tangerine*) yang bersih, cepat, dan responsif di berbagai ukuran layar — dari desktop lebar hingga smartphone layar kecil (`360px`).

### Pengalaman Berdasarkan Peran Pengguna

| Halaman | Akses | Fitur yang Tersedia |
| :--- | :---: | :--- |
| **`index.html`** *(Katalog)* | Public / `user` / `creator` | Daftar katalog dari `GET /api/media`, pencarian judul (`?title=`), filter status (`Semua`, `Ongoing`, `Finished`, `★ Koleksi Saya`), modal detail + link gambar asli API, serta tombol tambah/hapus **Koleksi Saya**. |
| **`login.html`** | Public | Form login JWT, tampilan error validasi `422` per field, banner notifikasi sesi berakhir (`401`) / penolakan akses (`403`), serta tombol **Isi Cepat Akun Demo**. |
| **`register.html`** | Public | Registrasi akun baru (otomatis mendapat role `user`), validasi `422` per field, dan pencegahan *double-submit*. |
| **`creator.html`** *(Creator Studio)* | Khusus **`creator`** | Dilindungi **Zero-Flash Route Guard** di `<head>` (tidak pernah tampil walau sebentar bagi `user`/guest), ringkasan statistik, CRUD penuh (**Create**, **Edit via `_method=PATCH`**, **Delete** dengan konfirmasi), upload cover via `FormData` + *live image preview*, dan penanganan error `403` tanpa crash. |

---

## Arsitektur Frontend

```mermaid
flowchart TB
    Pages["Halaman HTML<br/>index.html • login.html • register.html • creator.html"]
    Config["js/config.js<br/>API_BASE_URL • Storage Helper • escapeHtml() • Toast • 422 Helper"]
    Api["js/api.js<br/>apiFetch() Terpusat • Auto Bearer Token • FormData-Safe • Global 401"]
    Modules["Modul Fitur<br/>auth.js • catalog.js • creator.js"]
    Backend["FlipPlay REST API<br/>http://127.0.0.1:8000/api"]

    Pages --> Config
    Pages --> Modules
    Modules --> Api
    Api <-->|"JSON / multipart/form-data"| Backend
```

### Sorotan Teknis & Keamanan

- **Sentralisasi Request (`js/api.js`):** Seluruh komunikasi ke protected route melewati `apiFetch()` — otomatis menyisipkan `Authorization: Bearer <token>`, menjaga `Content-Type` tetap otomatis untuk `FormData`, dan menangani **`401 Unauthorized`** secara global (`handleExpiredSession()` → hapus `localStorage` & redirect ke `login.html` dengan pesan jelas).
- **Zero-Flash Route Guard (`creator.html`):** Pengecekan akses dijalankan langsung di `<head>` dengan menyembunyikan dokumen sejak awal sebelum render, lalu memverifikasi status penolakan (`401`/`403`) ke API saat dialihkan ke `login.html`.
- **Proteksi XSS (`escapeHtml()`):** Karena token JWT disimpan di `localStorage`, seluruh teks dinamis dari API (`title`, `genre`, `name`) disanitasi sebelum dirender ke `innerHTML`.
- **Loading State & Anti Double-Submit:** Animasi *skeleton card* saat pengambilan data dan tombol submit otomatis berstatus `disabled` selama request `POST`/`PATCH`/`DELETE` berjalan.

---

## Struktur Folder

```text
flipplay-frontend/
├── index.html          # Halaman utama katalog media, pencarian, detail modal & koleksi
├── login.html          # Halaman login JWT + verifikasi redirect & tombol akun demo
├── register.html       # Halaman registrasi akun baru (role default: user)
├── creator.html        # Halaman Creator Studio (Zero-Flash Route Guard + CRUD + Upload)
├── css/
│   └── style.css       # Editorial Dark Streaming UI + 5 breakpoint responsif (1024–360px)
├── js/
│   ├── config.js       # Konfigurasi terpusat API_BASE_URL, storage, anti-XSS, toast, error 422
│   ├── api.js          # Pembungkus fetch terpusat apiFetch() & handler global 401
│   ├── auth.js         # Register, Login, Logout (try...finally), renderNavbar(), Route Guard
│   ├── catalog.js      # Render katalog, live search, filter, detail modal, & Koleksi Saya
│   └── creator.js      # CRUD Creator Studio, FormData upload, method spoofing PATCH, preview
└── README.md           # Dokumentasi frontend ini
```

---

## Konfigurasi Base URL API

Buka **`js/config.js`** baris pertama — alamat backend otomatis menyesuaikan antara lokal dan production:

```javascript
const API_BASE_URL =
    window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost'
        ? 'http://127.0.0.1:8000/api'
        : 'https://flipplay-api.cgk.apps.skalo.cloud/api';
```

> Saat dibuka di lokal (`127.0.0.1:5500`), request otomatis mengarah ke Laravel lokal (`127.0.0.1:8000/api`). Saat dibuka di domain production (`front.studenthub.my.id`), request otomatis mengarah ke backend Skalo (`https://flipplay-api.cgk.apps.skalo.cloud/api`).

---

## Cara Menjalankan Lokal

Pastikan backend **`flipplay-api`** sudah berjalan terlebih dahulu di `http://127.0.0.1:8000` (`php artisan serve`).

> **Penting:** Jangan membuka `index.html` dengan *double-click* (`file:///...`) karena origin `null` akan ditolak oleh kebijakan CORS browser. Selalu jalankan lewat HTTP server lokal:

### Opsi A — VS Code Live Server *(Disarankan)*
1. Klik kanan **`flipplay-frontend/index.html`** di VS Code.
2. Pilih **Open with Live Server**.
3. Browser otomatis terbuka di **`http://127.0.0.1:5500`**.

### Opsi B — PHP Built-in Server
```powershell
cd flipplay-frontend
php -S 127.0.0.1:5500
```
Lalu buka **`http://127.0.0.1:5500`** di browser.

---

## Akun Demo untuk Pengujian

| Role | Email | Password | Tampilan UI yang Diharapkan |
| :--- | :--- | :--- | :--- |
| **`user`** | `naufal@example.com` | `password123` | Menu **Creator Studio tidak tampil**; akses langsung `creator.html` dialihkan ke `login.html` (`403`). |
| **`creator`** | `creator@flipplay.com` | `password123` | Menu **🎬 Creator Studio tampil** di navbar; dapat menambah, mengedit, mengunggah cover, & menghapus konten. |

---

## Checklist Pengujian Alur Utama

- [x] **Registrasi & Login `user`** → token tersimpan di `localStorage`, katalog tampil, menu Creator Studio tersembunyi.
- [x] **Route Guard** → `user` membuka `/creator.html` langsung, halaman tidak muncul sama sekali & dialihkan ke `login.html` dengan pesan error jelas.
- [x] **Login `creator` & Validasi `422`** → menu Creator Studio muncul; submit form kosong/tidak valid menampilkan pesan error di bawah masing-masing field.
- [x] **Upload Cover `FormData`** → *live preview* tampil, konten baru langsung muncul di halaman utama, dan `thumbnail_url` dapat dibuka di tab baru.
- [x] **Edit (`_method=PATCH`) & Hapus (`DELETE`)** → perubahan langsung sinkron ke katalog dan database.
- [x] **Simulasi Sesi Berakhir (`401`)** → hapus key `token` di DevTools → coba aksi protected (klik profil / `+ Koleksi` / refresh studio) → otomatis kembali ke `login.html` dengan pesan sesi berakhir.
- [x] **Logout & Penolakan Pasca-Logout** → klik Logout (`POST /api/auth/logout`), lalu coba aksi protected → request ditolak server (`401`).


---

## Pengembangan Fitur UAP (Development Challenge)

### Deskripsi Fitur Baru: Manajemen & Filter Status Koleksi Pribadi
Pada sesi Ujian Akhir Praktikum (UAP), halaman utama **`index.html`** dan logika **`js/catalog.js`** telah dikembangkan untuk terintegrasi penuh dengan fitur **Status Koleksi Pribadi** di backend FlipPlay:

1. **Menampilkan Koleksi Beserta Status & Keterangannya** — Setiap kartu media yang tersimpan di koleksi pengguna menampilkan *badge* status (`Planned`, `In Progress`, `Completed`) beserta keterangan resminya sesuai aturan bisnis:
   - **`planned`**: *Media sudah disimpan dan direncanakan untuk ditonton atau dibaca.*
   - **`in_progress`**: *Media sedang ditonton atau dibaca.*
   - **`completed`**: *Media sudah selesai ditonton atau dibaca.*
2. **Status Awal Otomatis `planned`** — Ketika pengguna menekan tombol **`+ Koleksi`**, frontend hanya mengirim `media_id` ke `POST /api/users/{user}/collection`; status awal **`planned`** ditetapkan sepenuhnya oleh backend lalu langsung ditampilkan pada kartu media.
3. **Mengubah Status Koleksi Secara Langsung** — Setiap kartu media di koleksi dilengkapi dropdown pengubah status yang mengirim `PATCH /api/users/{user}/collection/{media}` via `apiFetch()` lengkap dengan *disabled loading state* dan notifikasi *toast*.
4. **Menyaring Koleksi Berdasarkan Status** — Pada tab **`★ Koleksi Saya`**, tersedia bar filter status (**Semua Koleksi**, **Planned**, **In Progress**, **Completed**) yang memanggil `GET /api/users/{user}/collection?status=...` secara langsung ke backend.

### Cara Kerja Integrasi Frontend ↔ Backend (Panduan Cepat Belajar)

| Aksi di UI | Fungsi di `js/catalog.js` | Request API ke Backend | Hasil yang Tampil |
| :--- | :--- | :--- | :--- |
| **Klik `+ Koleksi`** | `toggleCollection()` | `POST /api/users/{id}/collection` *(hanya kirim `media_id`)* | Backend otomatis memberi status `planned`, kartu langsung menampilkan badge **Planned** + keterangan. |
| **Ganti Dropdown Status** | `updateCollectionStatus()` | `PATCH /api/users/{id}/collection/{mediaId}` *(kirim `{ status }`)* | Status tersimpan ke DB, badge & keterangan berubah otomatis, toast sukses muncul. |
| **Klik Filter Status** (`Planned`, `In Progress`, `Completed`, `Semua Koleksi`) | `loadUserCollection(true, status)` | `GET /api/users/{id}/collection?status=...` *(disaring di backend!)* | Katalog langsung merender hasil filter asli dari backend tanpa sekadar menyembunyikan elemen di frontend. |
| **Klik `✓ Di Koleksi`** | `toggleCollection()` | `DELETE /api/users/{id}/collection/{mediaId}` | Media dihapus dari koleksi pribadi user. |

### Daftar Seluruh Fitur Frontend yang Sudah Dibuat
- **Autentikasi & Keamanan:** Register (`register.html`), Login (`login.html`), Show/Hide Password, Logout (`POST /api/auth/logout`), `apiFetch()` terpusat + global `401` handler, sanitasi `escapeHtml()` anti-XSS.
- **Role & Akses Halaman:** Menu Creator Studio tampil khusus role `creator`, Zero-Flash Route Guard di `<head>` `creator.html`, penanganan `403 Forbidden` tanpa crash.
- **Katalog & Koleksi Pribadi:** Katalog `GET /api/media`, pencarian judul, filter genre & urutan (*sorting*), modal detail, serta **Status Koleksi Pribadi** (`planned`, `in_progress`, `completed`) + filter status langsung dari API.
- **Creator Studio:** CRUD lengkap (`POST`, `PATCH` via `_method`, `DELETE` dengan modal konfirmasi custom), upload cover `FormData` + preview & tombol batalkan gambar, serta pencarian cepat studio.

### Bagian yang Belum Selesai / Kendala
- Tidak ada — seluruh kebutuhan fitur *Development Challenge*, aturan bisnis, dan ketentuan teknis telah selesai diimplementasikan dan berjalan dengan baik.
