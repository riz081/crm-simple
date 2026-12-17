# CRM Simple — Project Monitoring

Pemantauan proyek dari penawaran deal hingga serah terima pemasangan. Laravel 13 + Sanctum, Next.js 16 App Router + TypeScript + Tailwind CSS 4, PostgreSQL 17.

## Jalankan

Prasyarat: Docker Engine / Docker Desktop dengan Docker Compose v2. Port **3000**, **8000**, dan **5433** (default `DB_PORT_HOST`) harus tersedia. Build pertama memerlukan internet.

```bash
docker compose up
```

Buka **http://localhost:3000**. Compose otomatis membangun image, menunggu database, menjalankan migration, mengisi demo pertama kali, membuat `storage:link`, lalu menjalankan frontend. Tidak perlu menyalin `.env`, memasang PHP/Node di host, atau menjalankan perintah setup tambahan.

```bash
docker compose up -d             # Jalankan di background
docker compose ps               # Periksa health ketiga service
docker compose logs -f backend   # Log backend
docker compose down             # Hentikan, data tetap tersimpan
docker compose up --build -d     # Build ulang setelah perubahan source
```

Database berada di named volume `postgres_data`; foto, application key, dan marker seed di `backend_storage`. Restart maupun rebuild container tidak menghapusnya. **Jangan menjalankan `docker compose down -v` kecuali ingin menghapus seluruh data dan foto.** Seed hanya otomatis pada startup pertama; seeder juga idempotent dan tidak menimpa perubahan data yang sudah ada.

## Akun demo

| Role | Email | Kata sandi |
|---|---|---|
| Admin proyek | `admin@crm.test` | `Password123!` |
| Tim lapangan | `budi@crm.test` | `Password123!` |
| Tim lapangan | `siti@crm.test` | `Password123!` |

Seed berisi 3 proyek, 15 tahap, dan 30 tugas. Dua proyek aktif; satu sengaja melewati target, satu proyek sudah selesai. Tanggal demo dihitung saat seed pertama kali dijalankan.

Koneksi database dari aplikasi host seperti DBeaver: host `localhost`, port `5433`, database `crm_simple`, user `crm`, password `crm_local_password` (atau nilai `DB_PASSWORD`). Backend di jaringan Docker tetap memakai `db:5432`.

## Alur penggunaan

1. Admin login → **Proyek → Buat proyek**. Lima tahapan otomatis dibuat dalam satu transaksi.
2. Buka detail proyek → tambahkan tugas pada tahapan, tentukan PIC dan tenggat. Tombol **Ubah** / **Hapus** mengelola tugas; pilihan status menyimpan perubahan langsung.
3. Tim lapangan login → **Tugas Saya** hanya menampilkan penugasannya. Pilih status tugas untuk memperbarui progres.
4. Pada HP, buka tab **Laporan**, pilih proyek, isi catatan, pilih tugas bila diperlukan. **Ambil foto** membuka preview kamera perangkat (belakang diutamakan); izinkan kamera lalu tekan **Jepret foto** untuk menambahkan JPEG ke laporan. Kamera otomatis dilepas setelah jepret/tutup. **Pilih galeri** tetap tersedia terpisah. Lampirkan 1–10 foto JPG/PNG/WebP, maksimal 5 MB per file. Foto baru dikirim ketika **Kirim laporan harian** ditekan.
5. Admin membuka detail proyek untuk membaca laporan dan melihat foto. Dashboard menampilkan progres terbaru serta proyek lewat target.
6. Admin mengubah status proyek menjadi **Selesai** ketika proses bisnis dinyatakan selesai. Status proyek tidak otomatis berubah hanya karena seluruh tugas saat ini selesai; ini menghindari proyek kosong/tugas belum lengkap dianggap sudah diserahterimakan.

## Aturan dan otorisasi

- Relasi: `projects → project_stages → tasks`; laporan terkait proyek dan opsional tugas; foto terkait laporan.
- Tahap tetap dan urut: **Survei → Produksi → Kirim → Pasang → Serah terima**. Urutan ditampilkan tetap; pengerjaan lintas tahap tidak dikunci.
- Status tahap diturunkan dari tugas: kosong/semua `todo` → `todo`; semua `done` → `done`; kombinasi lainnya → `in_progress`. Penulisan tugas dan sinkronisasi tahap dilakukan dalam transaksi dengan row lock tahap.
- Progres proyek = `done / seluruh tugas × 100`, dibulatkan dua desimal di backend. Tanpa tugas = **0%**.
- Lewat target = tanggal target sebelum hari ini dan status proyek bukan `completed`. Acuan hari: **Asia/Jakarta**.
- Admin mengelola seluruh proyek/tugas, memilih PIC tim lapangan, dan membaca dashboard/laporan.
- Tim lapangan hanya melihat tugasnya, mengubah status tugasnya, serta membuat/membaca laporan proyek yang memiliki penugasannya. Tugas yang ditautkan pada laporan harus tugas miliknya dan berasal dari proyek yang sama.
- Otorisasi backend memakai Policy dan pemeriksaan role. Scoped route binding menolak tahap/tugas milik proyek lain. FormRequest memvalidasi input; API Resource membatasi data respons.
- Menghapus tugas mempertahankan laporan dengan `task_id = null`. Menghapus proyek menghapus turunannya dan file foto.

## Nilai tambah

- **Mobile-first:** tab Tugas/Laporan agar form tidak tenggelam di bawah daftar panjang, filter proyek dan status, tombol sentuh besar, serta pilihan kamera/galeri terpisah.
- **Timeline tahapan:** ringkasan lima tahap, status/tugas selesai, dan tautan langsung ke bagian tugas setiap tahap.
- **PDF berita acara:** tombol **PDF serah terima** muncul setelah tahap Serah terima memiliki tugas dan seluruh tugasnya `done`. Backend memeriksa ulang syarat dan role admin. PDF A4 berisi data proyek, ringkasan tahap, tanggal cetak, kolom tanda tangan, serta foto/catatan dokumentasi. Foto diperkecil untuk PDF; file asli tetap utuh. Dompdf tidak diizinkan mengambil URL eksternal atau menjalankan PHP/JavaScript dari dokumen.

## Auth dan konfigurasi

Sanctum SPA menggunakan **cookie sesi HttpOnly, SameSite=Lax**, session rotation saat login, invalidation saat logout, dan proteksi CSRF. Tidak ada bearer token/password di `localStorage`. Cookie `XSRF-TOKEN` memang dapat dibaca JavaScript untuk dikirim kembali melalui header `X-XSRF-TOKEN`; ini bukan kredensial sesi.

Browser mengakses `/api`, `/sanctum`, dan `/storage` melalui reverse proxy Next.js sehingga origin tetap sama. Server Next.js memverifikasi role melalui `/api/me` untuk route guard; backend tetap sumber otorisasi. Login dibatasi 5 percobaan/menit per kombinasi email dan IP.

Contoh konfigurasi tersedia pada `backend/.env.example` dan `frontend/.env.example`. Compose memberi nilai default tanpa perlu file `.env`. Bila ingin mengakses dari HP pada jaringan lokal, buat `.env` di root dengan alamat mesin Docker:

```dotenv
FRONTEND_URL=http://192.168.1.10:3000
APP_URL=http://192.168.1.10:8000
SANCTUM_STATEFUL_DOMAINS=192.168.1.10:3000,192.168.1.10:8000,localhost:3000,localhost:8000
```

Kemudian jalankan `docker compose up -d`. Buka `http://192.168.1.10:3000` dari HP untuk akses LAN. **Kamera langsung memerlukan secure context: HTTPS atau localhost pada perangkat yang sama. HTTP melalui IP LAN tidak dapat membuka kamera**; gunakan HTTPS dengan sertifikat yang dipercaya perangkat, lalu sesuaikan `FRONTEND_URL` dan `APP_URL`. Galeri tetap dapat digunakan melalui HTTP. Browser akan meminta izin kamera; mikrofon tidak diminta. Gunakan hostname konsisten, jangan berganti antara `localhost` dan `127.0.0.1` dalam satu sesi.

**Konfigurasi ini untuk demo/lokal.** Sebelum dipublikasikan, ganti akun demo dan password database, gunakan HTTPS, set `SESSION_SECURE_COOKIE=true`, `APP_ENV=production`, serta batasi origin CORS. Application key dibuat acak otomatis dan disimpan persisten. Sesuai spesifikasi, foto berada di disk `public` dengan nama acak; **URL foto dapat diakses siapa pun yang mengetahui URL tersebut**. Jangan gunakan dokumentasi sensitif tanpa mengganti penyajian foto menjadi akses terautentikasi.

## REST API

Backend langsung: `http://localhost:8000`; melalui frontend: `http://localhost:3000`. Prefix semua endpoint berikut: `/api`. Semua kecuali login memerlukan sesi Sanctum. Respons resource `{ "data": ... }`; daftar proyek/laporan menyertakan `links` dan `meta` pagination.

| Method | Endpoint | Akses / fungsi |
|---|---|---|
| POST | `/login` | Email/password; mulai sesi |
| POST | `/logout` | Akhiri sesi |
| GET | `/me` | Identitas dan role |
| GET | `/users?role=tim_lapangan` | Admin; daftar PIC tim lapangan |
| GET | `/projects?page=1` | Admin; daftar proyek, 12/halaman |
| POST | `/projects` | Admin; buat proyek + lima tahapan |
| GET | `/projects/{project}` | Admin; detail, tahapan, tugas, progres |
| PATCH / PUT | `/projects/{project}` | Admin; ubah proyek |
| DELETE | `/projects/{project}` | Admin; hapus proyek dan turunannya |
| GET | `/projects/{project}/stages/{stage}/tasks` | Admin; daftar tugas tahap |
| POST | `/projects/{project}/stages/{stage}/tasks` | Admin; tambah tugas |
| PATCH | `/projects/{project}/stages/{stage}/tasks/{task}` | Admin; ubah tugas/PIC |
| DELETE | `/projects/{project}/stages/{stage}/tasks/{task}` | Admin; hapus tugas |
| PATCH | `/tasks/{task}/status` | Admin/PIC; `{ "status": "done" }` |
| GET | `/my-tasks` | Tim lapangan; tugas miliknya |
| POST | `/field-reports` | Tim lapangan; laporan multipart + foto |
| GET | `/projects/{project}/field-reports?page=1` | Admin/anggota proyek; 10/halaman |
| GET | `/projects/{project}/handover-pdf` | Admin; unduh PDF setelah tugas Serah terima selesai |
| GET | `/dashboard` | Admin; ringkasan dan progres proyek |

Laporan multipart: `project_id`, `task_id` opsional, `report_date` opsional (default hari ini, tidak boleh masa depan), `notes`, `photos[]` (1–10 file). Tipe MIME, ekstensi, dan ukuran setiap foto diperiksa. Jika penyimpanan gagal, transaksi rollback dan file yang sudah tersimpan dibersihkan.

Kode respons: `200` baca/ubah/login/logout, `201` buat, `204` hapus, `401` belum login, `403` tidak berwenang, `404` tidak ditemukan/relasi URL tidak cocok, `419` sesi/CSRF, `422` validasi, `429` login terlalu sering.

Untuk client API berbasis cookie: mulai dengan `GET /sanctum/csrf-cookie`, simpan cookie, lalu kirim `Origin: http://localhost:3000`, `Accept: application/json`, dan `X-XSRF-TOKEN` berisi cookie XSRF yang sudah di-URL-decode pada operasi tulis. Jangan menonaktifkan CSRF untuk pengujian.

## Pengujian

```bash
docker compose exec backend php artisan test --compact
```

Feature test memakai SQLite **in-memory**, dipaksa lewat bootstrap test dan pemeriksaan pengaman sebelum migration agar tidak menyentuh database demo PostgreSQL. Meliputi auth dua role, penolakan akses, scoped binding, CRUD, agregasi progres, batas tanggal, laporan/foto valid dan invalid, penghapusan file, seeding idempotent, serta otorisasi/kondisi PDF dan rendering foto JPG/PNG/WebP. GD dan SQLite test sudah tersedia di image backend.

Pengujian browser terhadap sistem Docker yang sedang berjalan (memerlukan Node.js di host):

```bash
cd frontend
npm ci
npx playwright install chromium
npm run test:e2e
npm run lint
npm run build
```

Jika Chrome sudah terpasang, gunakan `E2E_CHROME=1 npm run test:e2e`. Browser test membuat proyek pengujian sendiri dan membersihkannya setelah selesai: admin membuat proyek/tugas/PIC, tim login di viewport mobile, mengubah status dan mengunggah dua foto, admin melihat foto/progres/dashboard, mengubah dan menghapus tugas/proyek. Route guard, cookie HttpOnly, larangan dashboard lapangan, dan tidak adanya overflow horizontal ikut diperiksa.

`tests/camera.spec.ts` memakai kamera virtual Chromium, bukan kamera fisik: memeriksa preview, jepret JPEG, pelepasan kamera setelah jepret/batal, dan pesan izin ditolak/perangkat tidak ada/sedang dipakai/HTTPS diperlukan.

Untuk menguji persistensi sekaligus, jalankan `E2E_RESTART=1 npm run test:e2e`. Mode ini merestart ketiga service setelah upload lalu memeriksa sesi, laporan, foto, dan progres. Default project Compose: `crm-simple`; gunakan `E2E_COMPOSE_PROJECT=nama-project` jika memakai `docker compose -p`.

## Struktur

```text
backend/app/Models                  Relasi Eloquent dan casts
backend/app/Policies                Aturan akses
backend/app/Http/Requests            Validasi input
backend/app/Http/Resources           Bentuk respons API
backend/app/Http/Controllers/Api     Endpoint REST
backend/app/Services/ProjectProgress Agregasi progres dan sinkronisasi tahap
backend/database                    Migration, factories, demo seeder
backend/tests/Feature               Pengujian backend
frontend/src/app                    Route App Router dan guard server
frontend/src/components             Form, dashboard/detail, mobile, laporan
frontend/src/lib                    API client, auth, tipe, format
frontend/tests                      Pengujian browser end-to-end
docker-compose.yml                  Database + backend + frontend
```
