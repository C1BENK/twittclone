# Panduan Kontribusi Devora

Devora itu repo terbuka. Kalau mau memperbaiki tampilan, menambah fitur web, atau membenahi bug, kirim saja pull request ke branch `main`. Panduan ini menjelaskan alur dari fork sampai PR.

## Yang dibutuhkan

- Git
- Node.js 20 atau lebih baru dan npm
- VS Code, atau buka repo lewat github.dev dengan tombol "Edit di VS Code" di halaman Kontribusi UI
- Akun GitHub

## Alur kerja

1. Fork repo `C1BENK/twittclone` di GitHub.

2. Clone hasil fork, lalu buat branch baru.

   ```bash
   git clone https://github.com/USERNAME/twittclone.git
   cd twittclone
   git checkout -b ui/nama-perubahan
   ```

   Ganti `USERNAME` dengan nama akun GitHub kamu. Pakai awalan `ui/`, `fitur/`, atau `fix/` sesuai jenis perubahan.

3. Siapkan file environment frontend.

   Buat `mobile/.env` berisi:

   ```bash
   EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=isi_publishable_key_clerk_kamu
   ```

   Kalau perlu mencoba login dan data sungguhan, pakai Clerk project sendiri dan jalankan backend lokal. Untuk sekadar melihat halaman tanpa login, halaman sign-in sudah bisa dibuka.

4. Jalankan versi web.

   ```bash
   cd mobile
   npm install
   npx expo start --web
   ```

5. Edit file UI di VS Code.

   File yang paling sering disentuh:

   | File | Isi |
   | --- | --- |
   | `mobile/src/constants/theme.ts` | Warna, radius, jarak, dan ukuran teks |
   | `mobile/src/constants/tech.ts` | Ikon teknologi asli lewat MaterialCommunityIcons |
   | `mobile/src/components/` | Komponen bersama seperti PostCard, ProfileView, CommentCard |
   | `mobile/src/app/` | Halaman aplikasi sesuai rute Expo Router |

   Aturan tampilan yang dipakai proyek ini:

   - Latar hitam `#000000` dan aksen monokrom `#f4f4f5`. Jangan pakai ungu.
   - Ikon teknologi pakai ikon asli, bukan emoji.
   - Teks untuk pengguna pakai bahasa Indonesia, tanpa em dash.
   - Tombol harus berfungsi. Jangan tinggalkan tombol mati atau tautan palsu.
   - Layar yang mengambil data punya state loading, kosong, error, dan tombol coba lagi.
   - Tombol ikon saja wajib punya `accessibilityLabel`.
   - Radius sudut kecil, maksimal 12 untuk kartu.

6. Backend lokal (opsional, hanya kalau menyentuh backend).

   ```bash
   cd backend
   npm install
   npm run dev
   ```

   Variabel wajib ada di `backend/.env`: `MONGO_URI`, `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`. Upload gambar memakai Cloudinary kalau variabelnya diisi, atau penyimpanan lokal kalau tidak. Jangan pernah commit file `.env`.

7. Cek sebelum commit.

   ```bash
   cd mobile
   npx tsc --noEmit
   npx expo lint
   ```

   Kalau mengubah backend, jalankan `node --check` pada file yang diedit dan uji endpoint yang terkait.

8. Commit, push, lalu buka pull request ke `C1BENK/twittclone:main`.

   Contoh pesan commit:

   ```text
   ui: rapikan jarak tombol kirim di room
   fix: perbaiki label tombol balas di postingan
   fitur: tambah filter kategori di forum
   ```

   ```bash
   git push origin ui/nama-perubahan
   ```

## Isi pull request

- Jelaskan apa yang berubah dan kenapa.
- Lampirkan screenshot sebelum dan sesudah untuk perubahan visual.
- Tulis langkah yang sudah dites, misalnya halaman yang dibuka dan ukuran layar.
- Sebutkan kalau ada bagian yang belum selesai.

## Aturan review

- Satu PR fokus ke satu perubahan.
- Jangan campur perubahan backend kalau PR hanya menyentuh UI.
- Jangan kirim token, kunci rahasia, atau isi `.env`.
- Pastikan tampilan tetap rapi di layar HP dan web.
- PR kecil lebih cepat direview.

## Lisensi

Dengan mengirim pull request, perubahanmu dirilis dengan lisensi yang sama seperti repo. Lihat `mobile/LICENSE`.
