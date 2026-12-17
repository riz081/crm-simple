# TESTING.md — Manual Testing Project Monitoring (CRM Simple)

Dokumen ini berisi skenario uji manual untuk memverifikasi sistem sesuai requirement (Kasus C · Project Monitoring). Kerjakan berurutan dari atas ke bawah, karena beberapa skenario memakai data dari skenario sebelumnya.

**Legenda status:** ⬜ belum diuji · ✅ lulus · ❌ gagal · ⚠️ lulus dengan catatan

---

## 0. Prasyarat & data uji

| Item | Nilai |
|---|---|
| Frontend | `http://localhost:3000` |
| Backend API | `http://localhost:8000/api` |
| Akun admin proyek | `admin@crm.test` / `Password123!` |
| Akun tim lapangan 1 | `budi@crm.test` / `Password123!` |
| Akun tim lapangan 2 | `siti@crm.test` / `Password123!` |
| Database (Beekeeper Studio) | Host `localhost`, port `5433`, db `crm_simple`, user `crm`, password `crm_local_password` |
| File uji foto | `foto-ok.jpg` (< 5MB), `foto-besar.jpg` (> 5MB), `dokumen.pdf` |

> Data seed: 3 proyek (2 `active`, 1 `completed`), 15 tahapan, 30 tugas. Proyek seed "Signage Toko Merdeka" targetnya sudah lewat; "Partisi Klinik Sehat" sudah `completed`.

Alat bantu: browser (mode desktop dan mode HP lewat DevTools), Beekeeper Studio, Postman atau `curl`, dan terminal untuk Docker.

---

## 1. Setup & Docker

| ID | Langkah | Hasil yang diharapkan | Hasil aktual | Status |
|---|---|---|---|---|
| SET-01 | Jalankan `docker compose up --build` dari root repo | Semua service (`db`, `backend`, `frontend`) berjalan tanpa error | | ⬜ |
| SET-02 | Jalankan `docker compose ps` | Semua container berstatus `running` / `healthy` | | ⬜ |
| SET-03 | Buka `http://localhost:3000` | Halaman login tampil | | ⬜ |
| SET-04 | Cek data seed (login sebagai admin, buka daftar proyek) | Ada 3 proyek contoh, satu di antaranya lewat target | | ⬜ |
| SET-05 | Jalankan `docker compose down` lalu `docker compose up` lagi | Data proyek dan foto yang sudah diunggah tetap ada (volume persisten) | | ⬜ |
| SET-06 | Jalankan `docker compose exec backend php artisan test --compact` | Seluruh feature test lulus (SQLite in-memory, tidak menyentuh database demo) | | ⬜ |

---

## 2. Autentikasi & otorisasi role

| ID | Langkah | Hasil yang diharapkan | Hasil aktual | Status |
|---|---|---|---|---|
| AUTH-01 | Login admin dengan kredensial benar | Masuk, diarahkan ke `/dashboard` | | ⬜ |
| AUTH-02 | Login tim lapangan dengan kredensial benar | Masuk, diarahkan ke `/my-tasks` | | ⬜ |
| AUTH-03 | Login dengan password salah | Ditolak, muncul pesan error, tidak masuk | | ⬜ |
| AUTH-04 | Login dengan email kosong / format salah | Muncul pesan validasi (`required` / `email`) | | ⬜ |
| AUTH-05 | Login sebagai tim lapangan, buka manual `/projects/new` dan `/dashboard` | Ditolak atau diarahkan kembali, halaman admin tidak tampil | | ⬜ |
| AUTH-06 | Panggil `POST /api/projects` dengan sesi tim lapangan (cookie Sanctum) | Respons `403 Forbidden` | | ⬜ |
| AUTH-07 | Panggil `GET /api/dashboard` tanpa sesi login | Respons `401 Unauthorized` | | ⬜ |
| AUTH-08 | Klik logout, lalu tekan tombol Back di browser | Tidak bisa melihat halaman terproteksi, diarahkan ke login | | ⬜ |
| AUTH-09 | Ulangi login gagal (password salah) 6× berturut-turut dalam 1 menit untuk email yang sama | Percobaan ke-6 dan setelahnya ditolak `429 Too Many Requests` (batas 5/menit per email+IP) | | ⬜ |

---

## 3. Proyek dibuat (dari penawaran deal)

| ID | Langkah | Hasil yang diharapkan | Hasil aktual | Status |
|---|---|---|---|---|
| PRJ-01 | Login admin → `Proyek` → `Buat proyek`. Isi nama, pelanggan, lokasi, nilai, target selesai → simpan | Proyek tersimpan dan muncul di daftar proyek | | ⬜ |
| PRJ-02 | Buka detail proyek yang baru dibuat | Data pelanggan, lokasi, nilai, dan target selesai sesuai input | | ⬜ |
| PRJ-03 | Cek tahapan proyek baru | Terbentuk otomatis 5 tahapan berurutan: Survei → Produksi → Kirim → Pasang → Serah terima | | ⬜ |
| PRJ-04 | Simpan form dengan field wajib dikosongkan | Muncul pesan validasi per field, data tidak tersimpan | | ⬜ |
| PRJ-05 | Isi nilai proyek dengan huruf / angka negatif | Ditolak validasi `numeric`, `min:0` — data tidak tersimpan | | ⬜ |
| PRJ-06 | Isi target selesai dengan tanggal yang sudah lewat | **Diterima tanpa peringatan** (backend hanya memvalidasi format `Y-m-d`, tidak membatasi masa lalu) — catat bahwa aturan ini lolos validasi | | ⬜ |
| PRJ-07 | Edit proyek (ubah lokasi / target selesai) | Perubahan tersimpan dan tampil di detail proyek | | ⬜ |

---

## 4. Tahapan, tugas & PIC

| ID | Langkah | Hasil yang diharapkan | Hasil aktual | Status |
|---|---|---|---|---|
| TSK-01 | Di tahap "Survei", tambah tugas: judul, deskripsi, PIC (budi@crm.test), tenggat | Tugas muncul di bawah tahap "Survei" | | ⬜ |
| TSK-02 | Tambah minimal 2 tugas lagi di tahap berbeda (misal Produksi dan Pasang) | Tugas tampil di tahap yang tepat, tidak tertukar | | ⬜ |
| TSK-03 | Tambah tugas tanpa judul atau tanpa PIC | Muncul validasi (`required`; PIC harus user role `tim_lapangan`), tugas tidak tersimpan | | ⬜ |
| TSK-04 | Edit PIC tugas ke `siti@crm.test` | PIC berubah, tugas pindah ke daftar tim lapangan 2 | | ⬜ |
| TSK-05 | Hapus satu tugas | Tugas hilang dari tahap, persen progres dihitung ulang; laporan lama tetap ada dengan tugas kosong | | ⬜ |
| TSK-06 | Cek relasi proyek–tahap–tugas lewat `GET /api/projects/{id}` | Respons memuat 5 tahapan dan tugas di tiap tahapnya | | ⬜ |

---

## 5. Tugas milik tim lapangan

| ID | Langkah | Hasil yang diharapkan | Hasil aktual | Status |
|---|---|---|---|---|
| FLD-01 | Login `budi@crm.test` → `Tugas Saya` | Hanya tugas dengan PIC budi yang tampil | | ⬜ |
| FLD-02 | Login `siti@crm.test` → `Tugas Saya` | Tugas milik budi tidak tampil | | ⬜ |
| FLD-03 | Ubah status tugas: `todo` → `in_progress` | Status berubah dan tersimpan setelah refresh | | ⬜ |
| FLD-04 | Ubah status tugas: `in_progress` → `done` | Status berubah, persen progres proyek naik | | ⬜ |
| FLD-05 | Panggil `PATCH /api/tasks/{id}/status` untuk tugas milik siti memakai sesi budi | Respons `403 Forbidden` | | ⬜ |

---

## 6. Laporan lapangan & upload foto (WAJIB)

| ID | Langkah | Hasil yang diharapkan | Hasil aktual | Status |
|---|---|---|---|---|
| RPT-01 | Tim lapangan → tab **Laporan**, isi proyek + catatan + 1 foto `foto-ok.jpg` → kirim | Laporan tersimpan, muncul di riwayat laporan | | ⬜ |
| RPT-02 | Kirim laporan dengan 3 foto sekaligus | Ketiga foto tersimpan dan tampil | | ⬜ |
| RPT-03 | Kirim laporan tanpa foto (hanya catatan) | **Ditolak `422`** — `photos` wajib minimal 1 file | | ⬜ |
| RPT-04 | Upload `dokumen.pdf` sebagai foto | Ditolak (tipe file tidak valid: hanya `jpg/jpeg/png/webp`) | | ⬜ |
| RPT-05 | Upload `foto-besar.jpg` (> 5MB) | Ditolak (ukuran melebihi batas 5120 KB per file) | | ⬜ |
| RPT-06 | Kirim laporan dengan 11 foto sekaligus | Ditolak (maksimal 10 foto per laporan) | | ⬜ |
| RPT-07 | Buka foto yang sudah diunggah (klik / buka URL-nya) | Foto tampil dengan benar, bukan 404 | | ⬜ |
| RPT-08 | Refresh halaman, lalu login ulang | Laporan dan foto tetap ada | | ⬜ |
| RPT-09 | Buka form laporan di mode HP (DevTools, sekitar 375px) | Input kamera/galeri bisa dipakai, tombol mudah ditekan | | ⬜ |
| RPT-10 | Login admin → detail proyek → riwayat laporan | Catatan, tanggal, nama pelapor, dan foto tampil | | ⬜ |

---

## 7. Dashboard

| ID | Langkah | Hasil yang diharapkan | Hasil aktual | Status |
|---|---|---|---|---|
| DSH-01 | Login admin → `Dashboard` | Jumlah proyek aktif sesuai jumlah proyek berstatus `active` | | ⬜ |
| DSH-02 | Bandingkan persen progres satu proyek dengan hitungan manual (tugas `done` ÷ total tugas × 100) | Angka di dashboard sama dengan hitungan manual (dibulatkan 2 desimal) | | ⬜ |
| DSH-03 | Ubah satu tugas menjadi `done` lalu refresh dashboard | Persen progres proyek tersebut bertambah | | ⬜ |
| DSH-04 | Cek proyek seed "Signage Toko Merdeka" (target lewat, status `active`) | Proyek muncul di daftar "lewat target" (acuan hari Asia/Jakarta) | | ⬜ |
| DSH-05 | Tandai proyek lewat target sebagai `completed` | Proyek keluar dari daftar "lewat target" dan dari hitungan proyek aktif | | ⬜ |
| DSH-06 | Buat proyek baru tanpa tugas | Dashboard tidak error (progres 0%, bukan NaN / error pembagian nol) | | ⬜ |

---

## 8. Nilai tambah (opsional)

| ID | Langkah | Hasil yang diharapkan | Hasil aktual | Status |
|---|---|---|---|---|
| VAL-01 | Buka halaman tim lapangan di layar HP (lebar sekitar 375px) | Tata letak tidak pecah, tidak ada scroll horizontal | | ⬜ |
| VAL-02 | Periksa tab **Tugas** dan **Laporan** di `Tugas Saya` | Keduanya menampilkan data sesuai tab, tanpa error kosong yang tidak wajar | | ⬜ |
| VAL-03 | Ubah status tugas dari `Tugas Saya` lalu refresh | Status berubah dan tersimpan di backend (persisten) | | ⬜ |
| VAL-04 | Selesaikan semua tugas di tahap "Serah terima", lalu generate berita acara | File PDF terunduh | | ⬜ |
| VAL-05 | Buka PDF berita acara | Berisi data proyek, daftar tahapan, tanggal, dan foto dokumentasi | | ⬜ |

---

## 9. Pengujian cepat via API (opsional)

Backend memakai **Sanctum SPA cookie** — tidak ada bearer token. Semua request butuh cookie sesi + header `Origin: http://localhost:3000` + `Accept: application/json`; request tulis juga butuh `X-XSRF-TOKEN`. Tanpa header ini request dianggap non-stateful dan berakhir error `500 Route [login] not defined` (bukan 401).

```bash
# Siapkan cookie jar dan helper ambil XSRF
JAR=$(mktemp)
H=(-H 'Origin: http://localhost:3000' -H 'Accept: application/json')
xsrf() { grep XSRF-TOKEN "$JAR" | awk '{print $NF}' | python3 -c 'import sys,urllib.parse;print(urllib.parse.unquote(sys.stdin.read().strip()))'; }

# 1. Ambil cookie CSRF lalu login sebagai admin
curl -s -c "$JAR" -b "$JAR" http://localhost:8000/sanctum/csrf-cookie > /dev/null
curl -s -c "$JAR" -b "$JAR" -X POST http://localhost:8000/api/login \
  -H 'Content-Type: application/json' "${H[@]}" \
  -H "X-XSRF-TOKEN: $(xsrf)" \
  -d '{"email":"admin@crm.test","password":"Password123!"}'

# 2. Identitas sesi
curl -s -b "$JAR" "${H[@]}" http://localhost:8000/api/me

# 3. Dashboard
curl -s -b "$JAR" "${H[@]}" http://localhost:8000/api/dashboard

# 4. Daftar proyek
curl -s -b "$JAR" "${H[@]}" 'http://localhost:8000/api/projects?page=1'

# 5. Upload laporan + foto (ganti PROJECT_ID; login ulang sebagai budi dulu)
curl -s -b "$JAR" -X POST http://localhost:8000/api/field-reports \
  "${H[@]}" -H "X-XSRF-TOKEN: $(xsrf)" \
  -F "project_id=PROJECT_ID" -F "notes=Survei selesai" -F "photos[]=@foto-ok.jpg"

# 6. Logout
curl -s -b "$JAR" -c "$JAR" -X POST http://localhost:8000/api/logout \
  "${H[@]}" -H "X-XSRF-TOKEN: $(xsrf)"
```

> Kode respons: `200` baca/ubah/login/logout · `201` buat · `204` hapus · `401` belum login · `403` tidak berwenang · `404` tidak ditemukan · `419` sesi/CSRF · `422` validasi · `429` login terlalu sering.

---

## 10. Ringkasan hasil

| Modul | Total | ✅ | ❌ | ⚠️ |
|---|---|---|---|---|
| Setup & Docker | 6 | | | |
| Autentikasi & role | 9 | | | |
| Proyek | 7 | | | |
| Tahapan, tugas & PIC | 6 | | | |
| Tugas tim lapangan | 5 | | | |
| Laporan & foto | 10 | | | |
| Dashboard | 6 | | | |
| Nilai tambah | 5 | | | |
| **Total** | **54** | | | |

## 11. Catatan bug / temuan

| No | ID test | Deskripsi bug | Tingkat (rendah / sedang / tinggi) | Status perbaikan |
|---|---|---|---|---|
| 1 | | | | |
