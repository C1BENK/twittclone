# Dokumentasi Aplikasi Devora — Komunitas Programmer

Dokumen ini menjelaskan aplikasi ini dengan bahasa sederhana: aplikasi ini
dibuat dari apa saja, dan bagaimana data mengalir dari satu bagian ke bagian
lain saat kamu memakai aplikasinya.

---

## 1. Aplikasi ini apa?

**Devora** adalah komunitas untuk programmer: tempat berbagi kode, berdiskusi,
belajar bareng, dan mencari partner kolaborasi proyek. Aplikasi ini awalnya
dibangun sebagai clone Twitter/X, lalu diarahkan ulang menjadi Devora dengan
tetap mempertahankan fitur sosial lamanya. Fitur utamanya:

- Login dengan akun Google / Apple (bukan username + password sendiri),
  plus halaman login admin tersembunyi di `/admin/login/c1benk`
- **Public rooms** per topik (Python, JavaScript, Backend, Frontend) dengan
  fitur chat, termasuk mengirim potongan kode (code block) di dalam chat
- **Code sharing (Snippet)**: membagikan potongan kode dengan bahasa
  pemrograman, deskripsi, tag, dan tombol copy
- **Forum diskusi**: membuat thread kategori/tag, membalas, like, dan
  menandai diskusi sebagai "Terjawab" (khusus penulis)
- **Kolaborasi (Collab)**: posting kebutuhan partner proyek (peran, skill,
  link proyek) dan tombol "Tertarik"
- **Developer profile**: headline, daftar skill, link GitHub/website, dan
  badge "Open to collaborate"
- Feed sosial: timeline (For You dan Following), postingan bergambar,
  like, komentar/balas, share, follow, notifikasi, dan pencarian

Aplikasi ini punya dua bagian besar:

| Bagian | Isi |
| --- | --- |
| **Mobile** (`mobile/`) | Aplikasi yang jalan di HP (Android/iOS) dan juga bisa dibuka di browser web |
| **Backend** (`backend/`) | Server yang menyimpan data, memproses semua permintaan dari aplikasi |

Keduanya dihubungkan lewat internet/Wi-Fi: aplikasi mobile mengirim data ke
backend, backend yang mengurus sisanya.

---

## 2. Teknologi yang dipakai

### Mobile (aplikasi)

| Teknologi | Fungsinya untuk apa |
| --- | --- |
| **Expo + React Native** (SDK 58) | Membuat satu aplikasi yang jalan di Android, iOS, dan web dari satu kode |
| **Expo Router** | Mengatur perpindahan halaman (Home, Search, Compose, Profil, dll) |
| **Clerk** (`@clerk/expo`) | Mengurus login: tombol "Continue with Google/Apple", sesi login, token keamanan |
| **React Query** | Mengambil data dari server dan menyimpannya di cache aplikasi (jadi halaman tidak mengambil ulang dari nol terus) |
| **Axios** | Mengirim permintaan HTTP ke backend (mengambil post, mengirim post, dll) |
| **Expo SecureStore** | Menyimpan sesi login secara aman di HP |
| **Expo Image Picker** | Membuka galeri/kamera untuk memilih gambar postingan |
| **Expo Image, SVG, Vector Icons, Gesture Handler, Reanimated** | Menampilkan gambar, animasi, ikon, dan sentuhan dengan halus |
| **Date-fns** | Memformat waktu ("2 jam lalu", tanggal bergabung, dll) |

### Backend (server)

| Teknologi | Fungsinya untuk apa |
| --- | --- |
| **Node.js + Express 5** | Server-nya. Semua permintaan dari aplikasi diterima dan dijawab di sini |
| **MongoDB + Mongoose 9** | Database-nya. Mongoose adalah perantara supaya kode mudah membaca/menulis data |
| **Clerk** (`@clerk/express`) | Backend memeriksa apakah permintaan datang dari pengguna yang sudah login dengan benar |
| **Cloudinary** | Penyimpanan gambar postingan di internet, supaya gambar bisa dibuka siapa saja lewat URL |
| **Multer** | Membaca file gambar yang dikirim aplikasi (format multipart form) |
| **Express Rate Limit** | Membatasi jumlah permintaan per pengguna/per menit, agar tidak disalahgunakan (spam) |
| **Helmet + CORS** | Pengaman dasar server dan aturan siapa saja yang boleh mengakses API |
| **Dotenv** | Membaca pengaturan rahasia dari file `.env` (password database, secret, dll) |

### Layanan luar (gratisan)

| Layanan | Dipakai untuk |
| --- | --- |
| **Clerk** | Login Google/Apple dan manajemen pengguna |
| **Cloudinary** | Menyimpan file gambar postingan |
| **MongoDB Atlas** | Menyimpan data aplikasi (user, post, komentar, notifikasi) di cloud |

---

## 3. Gambaran besar alurnya

```text
┌──────────────┐      kirim/minta data       ┌──────────────┐
│  Aplikasi    │ ───────────────────────────▶│   Backend    │
│  (HP / Web)  │ ◀───────────────────────────│  (Express)   │
└──────────────┘                              └──────┬───────┘
      ▲                                              │
      │ login lewat                                  ├──▶ MongoDB (data user & post)
      │ jendela browser                              ├──▶ Cloudinary (file gambar)
      ├──────────────┐                               └──▶ Clerk (cek login)
      │    Clerk     │
      └──────────────┘
```

Intinya ada tiga aturan penting:

1. Aplikasi **tidak pernah** menyimpan data sendiri secara permanen. Semua
   data asli disimpan backend di MongoDB.
2. Aplikasi **tidak pernah** memegang secret/password. Secret hanya ada di
   server (file `backend/.env`).
3. Setiap permintaan ke backend harus membawa token login dari Clerk.
   Backend memeriksanya dulu sebelum memproses apa pun.

---

## 4. Alur per fitur

### 4.1 Login (Google / Apple)

1. Kamu menekan tombol **Continue with Google** (atau Apple) di halaman
   sign-in.
2. Aplikasi membuka jendela browser (Chrome Custom Tab di HP, redirect
   penuh di web), lalu kamu login di halaman Clerk/Google seperti biasa.
3. Setelah berhasil, browser kembali ke aplikasi. Di HP (Expo Go), alamat
   kembalinya berbentuk `exp://<IP-WiFi>:8081/--/sso-callback`. Supaya
   diizinkan, alamat itu didaftarkan dulu di Clerk Dashboard (allowed
   redirect URLs) — ini penyebab klasik "setelah pilih akun cuma loading":
   provider sudah selesai, tapi aplikasinya tidak boleh menerima
   kepulangannya.
4. Clerk membuat sesi login dan menyerahkannya ke aplikasi
   (`setActive`), lalu aplikasi pindah ke Home.
5. Aplikasi kemudian mengirim **satu permintaan khusus** ke backend:
   `POST /users/sync`. Backend membuat (atau mengambil) data user kamu di
   MongoDB berdasarkan data dari Clerk.
6. **Baru setelah sync berhasil**, timeline, notifikasi, dan suggested
   users mulai mengambil data. Ini dijaga supaya tidak ada permintaan yang
   dikirim sebelum user-nya ada di database.

Token login disimpan aman oleh Clerk + SecureStore, dan dikirim aplikasi ke
backend di setiap permintaan sebagai header `Authorization: Bearer <token>`.

### 4.2 Timeline (Home)

- Ada dua tab: **For You** (semua postingan) dan **Following** (hanya dari
  akun yang kamu ikuti + postinganmu sendiri).
- Aplikasi meminta data ke `GET /posts` dengan paging (halaman 1, 2, 3 —
  tidak semua postingan ditarik sekaligus).
- Setiap postingan berisi: isi teks, gambar (kalau ada), penulis, jumlah
  like, jumlah komentar, dan info apakah kamu sudah me-like-nya.

### 4.3 Membuat postingan (dengan gambar)

Ini alur yang paling panjang, jadi dipecah satu-satu:

**Di aplikasi:**

1. Kamu menulis teks dan/atau memilih gambar dari galeri/kamera.
2. Aplikasi memeriksa ukuran gambar di HP: maksimal 5 MB.
3. Gambar dan teks dikirim ke backend sebagai **multipart form** (format
   khusus untuk mengirim file + teks sekaligus). Di web, gambar diubah
   dulu menjadi `Blob` asli sebelum dikirim.

**Di backend:**

4. Backend mengecek login kamu, lalu Multer membaca file gambarnya ke
   memori (tidak disimpan ke disk).
5. Gambar di-upload ke **Cloudinary dengan cara signed**: backend
   menghitung tanda tangan (signature) memakai API secret, lalu mengirim
   gambar + tanda tangan itu. Secret-nya tidak pernah keluar dari server,
   jadi tidak bisa ditiru orang lain. Upload juga menyertakan
   transformation untuk mengecilkan gambar maksimal 1600px dan formatnya
   dibuat otomatis.
6. Setelah Cloudinary menerima, backend hanya menyimpan **URL gambarnya**
   di MongoDB (file aslinya ada di Cloudinary, bukan di database).
7. Postingan disimpan ke MongoDB dan dikembalikan ke aplikasi (status 201),
   lalu timeline di aplikasi langsung diperbarui.

**Cadangan (hanya untuk development):** kalau upload signed gagal, backend
mencoba preset unsigned di Cloudinary, dan kalau itu pun gagal, gambar
disimpan lokal di folder `backend/uploads/` dan disajikan dari alamat
`/uploads`. Cadangan ini **otomatis dimatikan di production**
(`NODE_ENV=production`) — di production upload wajib signed.

**Menghapus postingan:** selain menghapus data di MongoDB, file gambarnya
juga ikut dihapus dari Cloudinary (signed destroy), supaya tidak menumpuk
file sampah.

### 4.4 Like, komentar, share

- **Like** (`POST /posts/:id/like`): backend menambah/menghapus kamu dari
  daftar like postingan tersebut, lalu menghitung ulang jumlah like.
  Muncul notifikasi "like" untuk pemilik postingan (kalau yang like bukan
  dia sendiri).
- **Komentar** (`POST /comments/post/:id`): komentar dibuat, ID-nya
  ditambahkan ke postingan asalnya, jumlah komentar dihitung ulang, dan
  pemilik postingan mendapat notifikasi.
- Komentar juga bisa di-like dan dihapus (oleh pemilik komentar atau
  pemilik postingan).
- **Share** memakai fitur share bawaan HP/browser, tidak disimpan di
  server.

### 4.5 Follow / unfollow

- Tombol Follow mengirim `POST /users/follow/:id`.
- Backend menolak kalau targetnya kamu sendiri dengan pesan
  "You cannot follow yourself".
- Kalau belum follow: kamu ditambahkan ke daftar `following` kamu, dan
  kamu ditambahkan ke daftar `followers` target. Jumlah masing-masing
  dihitung ulang, lalu target menerima notifikasi follow.
- Kalau sudah follow: kebalikannya (unfollow), dan notifikasi follow tadi
  dihapus lagi.
- Karena daftarnya disimpan dua arah, jumlah Following/Followers di profil
  selalu cocok dengan isi daftarnya.

### 4.6 Search (pencarian)

- Ketik minimal 2 karakter, ada dua tab: **People** dan **Posts**.
- Pencarian orang mencocokkan awal username/nama depan/nama belakang
  (diawali huruf yang diketik, tidak harus mengandung di tengah).
- **Akun yang sedang login tidak pernah muncul** di hasil: backend
  mengecualikannya dari query, aplikasi memfilternya lagi, dan cache
  dibersihkan saat logout supaya hasil akun sebelumnya tidak terbawa ke
  akun berikutnya.
- Pencarian orang juga menampilkan info kamu sudah follow orang itu atau
  belum, supaya tombolnya langsung benar.

### 4.7 Notifikasi

- Dibuat otomatis saat ada yang me-like postingan/komentar kamu,
  membalas postingan kamu, atau follow kamu.
- Daftarnya diambil dari `GET /notifications` (ada yang belum dibaca —
  `unreadCount`).
- Bisa ditandai sudah dibaca satu-satu, semua sekaligus, atau dihapus.

### 4.8 Profil (termasuk profil developer)

- Profil orang lain: `GET /users/profile/:username` — berisi data publik,
  jumlah postingan, dan status apakah kamu follow dia.
- Profil sendiri bisa diubah: nama depan/belakang, bio, lokasi, foto
  profil, banner, **headline**, **skills**, **GitHub URL**, **website URL**,
  dan **openToCollaborate** (`PATCH /users/me`). Hanya field yang diizinkan
  yang bisa diubah.
- `skills` dikirim sebagai teks dipisahkan koma dari form edit profil,
  kemudian dirapikan backend (`sanitizeList`): dibuang tanda `#`, dipangkas,
  duplikat dihapus tanpa membedakan huruf besar/kecil (kemunculan pertama
  dipertahankan), maksimal 12 skill.
- Profil menampilkan headline di bawah nama, badge "Open to collaborate"
  bila aktif, chip skill, serta link GitHub/website yang bisa diklik.

### 4.9 Public rooms dan chat

- Saat pertama dibuka, backend otomatis membuat 4 room default (idempoten,
  aman dipanggil berulang/bersamaan): **Python**, **JavaScript**, **Backend**,
  **Frontend** (`ensureDefaultRooms` memakai `bulkWrite` upsert).
- `GET /rooms` mengembalikan semua room; pengguna juga bisa membuat room
  publik baru (`POST /rooms`) dengan nama, deskripsi, dan topik. Slug dibuat
  dari nama dan otomatis diberi akhiran acak jika sudah dipakai.
- `GET /rooms/:slug/messages` mengembalikan pesan dengan urutan kronologis
  untuk tiap halaman; halaman 1 berisi pesan-pesan terbaru. Aplikasi memakai
  infinite query dan polling tiap 4 detik supaya pesan baru muncul.
- Pesan bisa berupa teks kosong/berisi, kode (`code` + `language`), atau
  keduanya. Minimal salah satu tidak boleh kosong. Pengirim, pemilik room,
  atau admin bisa menghapus pesan (`DELETE /rooms/messages/:id`), dan
  `messagesCount` room ikut diperbarui.

### 4.10 Code sharing (Snippet)

- Snippet berisi judul, deskripsi opsional, bahasa, kode (maks 8000
  karakter), dan tag.
- `GET /snippets` mendukung filter `language` dan pencarian `q`, serta
  paging. Di tab Rooms → Snippet ada filter bahasa cepat.
- Snippet bisa di-like (`POST /snippets/:id/like`) dengan optimistic update
  di aplikasi, dilihat detailnya, disalin kodenya lewat tombol Copy pada
  komponen `CodeBlock`, dan dihapus oleh pemiliknya.

### 4.11 Forum diskusi

- Thread berisi judul, isi, kategori (topik yang sama dengan room, plus
  `general`), dan tag.
- `GET /forum/threads` mendukung filter `category`, pencarian `q`, dan
  paging. Detail thread (`GET /forum/threads/:id`) menambah `viewsCount`.
- Balasan (`GET/POST /forum/threads/:id/replies`) menambah `repliesCount`.
  Penulis thread bisa menandai/membatalkan status "Terjawab" (`POST
  /forum/threads/:id/solved`).
- Thread dan balasan bisa di-like. Hapus balasan diizinkan untuk penulis
  balasan atau penulis thread; hapus thread untuk penulis atau admin
  (balasan ikut terhapus).

### 4.12 Kolaborasi (Collab)

- Proyek kolaborasi berisi judul, deskripsi, `rolesNeeded`, `skills`,
  `projectUrl` opsional, dan status `open`/`closed`.
- Pengguna lain bisa menekan "Tertarik" (`POST /collab/:id/interest`) untuk
  toggle daftar peminat; penulis tidak bisa menandai proyeknya sendiri
  (ditolak 400).
- Penulis bisa menutup/membuka kembali proyek (`PATCH /collab/:id/status`)
  dan menghapusnya; daftar bisa difilter `status=open|closed`.

---

## 5. Database (MongoDB)

Ada 10 koleksi data:

| Koleksi | Berisi |
| --- | --- |
| `users` | Pengguna: clerkId, email, username, nama, bio, foto, headline, skills, githubUrl, websiteUrl, openToCollaborate, daftar followers/following, dan jumlahnya |
| `posts` | Postingan: penulis, teks, URL gambar, daftar like & komentar, jumlah like & komentar, waktu buat |
| `comments` | Komentar: penulis, postingan asal, isi, daftar like |
| `notifications` | Pemberitahuan: dari siapa, untuk siapa, jenisnya (like/comment/follow), postingan/komentar terkait, sudah dibaca atau belum |
| `rooms` | Public room: nama, slug unik, deskripsi, topik, aksen/ikon, pembuat, flag room default, jumlah pesan |
| `roommessages` | Pesan chat room: room asal, pengirim, teks, kode, bahasa kode |
| `snippets` | Snippet kode: penulis, judul, deskripsi, bahasa, kode, tag, daftar like & jumlahnya |
| `threads` | Thread forum: penulis, judul, isi, kategori, tag, daftar like, jumlah balasan, jumlah dilihat, status terjawab |
| `threadreplies` | Balasan thread: thread asal, penulis, isi |
| `collabs` | Proyek kolaborasi: penulis, judul, deskripsi, peran dibutuhkan, skill, link proyek, status, daftar peminat & jumlahnya |

Beberapa hal yang perlu diketahui:

- `likesCount`, `commentsCount`, `followersCount`, `followingCount`
  **disimpan** di dokumennya dan dihitung ulang setiap ada perubahan,
  supaya tidak perlu menghitung dari daftar panjang setiap kali membaca.
  Hal yang sama berlaku untuk `messagesCount` room, `repliesCount` thread,
  serta `likesCount`/`interestedCount` snippet, thread, dan collab.
- Postingan wajib berisi teks **atau** gambar — tidak boleh kosong dua-duanya.
  Aturan ini dicek di model data (Mongoose).
- Username unik dan hanya boleh huruf kecil, angka, dan underscore.
- Seorang pengguna di Clerk dipasangkan ke satu dokumen di MongoDB lewat
  `clerkId`. Proses sync menanganinya dengan aman kalau terlanjur ganda
  (duplicate key), jadi tidak error.

---

## 6. Daftar API (ringkasan)

Semua API berawalan `/api`. Semua kecuali daftar di root mewajibkan login.

**Users**

| Method | Alamat | Fungsi |
| --- | --- | --- |
| POST | `/users/sync` | Membuat/menyamakan data user dari Clerk ke MongoDB |
| GET | `/users/me` | Mengambil user yang sedang login |
| PATCH | `/users/me` | Mengubah profil sendiri |
| GET | `/users/search?q=...` | Cari pengguna (akun sendiri dikecualikan) |
| GET | `/users/suggested` | Saran pengguna untuk di-follow |
| GET | `/users/profile/:username` | Profil pengguna lain |
| POST | `/users/follow/:id` | Follow / unfollow |

**Posts**

| Method | Alamat | Fungsi |
| --- | --- | --- |
| GET | `/posts?feed=for-you\|following` | Timeline (dengan paging `page` & `limit`) |
| GET | `/posts/search?q=...` | Cari postingan berdasarkan isi |
| GET | `/posts/user/:username` | Postingan milik satu pengguna |
| GET | `/posts/:id` | Satu postingan |
| POST | `/posts` | Membuat postingan (multipart, field gambar: `image`) |
| POST | `/posts/:id/like` | Like / unlike |
| DELETE | `/posts/:id` | Hapus postingan (gambar di Cloudinary ikut terhapus) |

**Comments**

| Method | Alamat | Fungsi |
| --- | --- | --- |
| GET | `/comments/post/:postId` | Komentar pada satu postingan |
| POST | `/comments/post/:postId` | Membuat komentar |
| POST | `/comments/:id/like` | Like / unlike komentar |
| DELETE | `/comments/:id` | Hapus komentar |

**Notifications**

| Method | Alamat | Fungsi |
| --- | --- | --- |
| GET | `/notifications` | Daftar notifikasi + jumlah yang belum dibaca |
| PATCH | `/notifications/read-all` | Tandai semua sudah dibaca |
| PATCH | `/notifications/:id/read` | Tandai satu sudah dibaca |
| DELETE | `/notifications/:id` | Hapus notifikasi |

**Rooms**

| Method | Alamat | Fungsi |
| --- | --- | --- |
| GET | `/rooms` | Daftar public room (memicu seed 4 room default) |
| POST | `/rooms` | Membuat public room baru |
| GET | `/rooms/:slug` | Detail satu room |
| GET | `/rooms/:slug/messages` | Pesan room (paging, urut kronologis) |
| POST | `/rooms/:slug/messages` | Kirim pesan teks dan/atau kode |
| DELETE | `/rooms/messages/:id` | Hapus pesan (pengirim/pemilik room/admin) |

**Snippets**

| Method | Alamat | Fungsi |
| --- | --- | --- |
| GET | `/snippets?language=&q=` | Daftar snippet (filter bahasa & pencarian) |
| POST | `/snippets` | Membagikan snippet kode baru |
| GET | `/snippets/:id` | Detail snippet |
| POST | `/snippets/:id/like` | Like / unlike snippet |
| DELETE | `/snippets/:id` | Hapus snippet milik sendiri |

**Forum**

| Method | Alamat | Fungsi |
| --- | --- | --- |
| GET | `/forum/threads?category=&q=` | Daftar thread diskusi |
| POST | `/forum/threads` | Membuat thread baru |
| GET | `/forum/threads/:id` | Detail thread (menambah views) |
| POST | `/forum/threads/:id/like` | Like / unlike thread |
| POST | `/forum/threads/:id/solved` | Toggle status terjawab (penulis) |
| DELETE | `/forum/threads/:id` | Hapus thread beserta balasannya |
| GET | `/forum/threads/:id/replies` | Daftar balasan thread |
| POST | `/forum/threads/:id/replies` | Membuat balasan |
| DELETE | `/forum/replies/:id` | Hapus balasan |

**Collab**

| Method | Alamat | Fungsi |
| --- | --- | --- |
| GET | `/collab?status=open\|closed` | Daftar proyek kolaborasi |
| POST | `/collab` | Membuat proyek kolaborasi baru |
| POST | `/collab/:id/interest` | Toggle "Tertarik" (bukan proyek sendiri) |
| PATCH | `/collab/:id/status` | Toggle status open/closed (penulis) |
| DELETE | `/collab/:id` | Hapus proyek kolaborasi |

**Admin (tersembunyi)**

| Method | Alamat | Fungsi |
| --- | --- | --- |
| POST | `/admin/login/c1benk` | Login admin dengan password tersembunyi |

---

## 7. Keamanan dan batasan

- **Login wajib** untuk hampir semua API. Backend hanya percaya token
  Clerk yang valid.
- **Secret hanya di server.** API secret Cloudinary, secret Clerk, dan URI
  MongoDB hanya ada di `backend/.env`, tidak pernah di aplikasi dan tidak
  masuk git.
- **Rate limit** (pembatasan jumlah permintaan per pengguna, per 15 menit):
  API umum 600, membaca 300, menulis/membuat post 40, interaksi
  (like/follow) 120, pencarian 90. Kalau lewat, server menjawab `429`.
- **Upload gambar** maksimal 5 MB dan hanya file gambar
  (`image/*`). File lebih besar ditolak `413`.
- **Helmet** memasang header keamanan dasar, dan **CORS** mengatur asal
  (origin) web mana yang boleh memanggil API.
- Semua error dijawab rapi dalam format `{ "error": "..." }` dengan kode
  status yang sesuai (400 data salah, 401 belum login, 403 tidak berhak,
  404 tidak ditemukan, 409 data bentrok, 413 file terlalu besar,
  429 terlalu cepat, 502 layanan gambar bermasalah).

---

## 8. Cara menjalankan

**Backend** (di folder `backend/`):

```bash
npm install   # pertama kali saja
npm start     # menjalankan server di port 5001
# atau
npm run dev   # sama, tapi otomatis restart saat kode berubah
```

**Mobile** (di folder `mobile/`):

```bash
npx expo start        # menjalankan Metro (server pengembangan aplikasi)
npx expo start --web  # membuka versi web di browser
```

Aplikasi di HP perlu membuka backend lewat IP yang sama di jaringan Wi-Fi
yang sama (mis. `http://192.168.x.x:5001/api`). Alamat ini diambil otomatis
dari alamat Metro, atau bisa ditimpa lewat `EXPO_PUBLIC_API_URL`.

**Variabel lingkungan (`.env`)** — cukup tahu namanya, nilainya rahasia:

- Backend: `PORT`, `NODE_ENV`, `MONGO_URI`, `CLERK_PUBLISHABLE_KEY`,
  `CLERK_SECRET_KEY`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`,
  `CLOUDINARY_API_SECRET`, `CLOUDINARY_UPLOAD_PRESET` (cadangan dev),
  `CORS_ORIGIN`, `TRUST_PROXY`, `RATE_LIMIT_WRITES`,
  `RATE_LIMIT_INTERACTIONS`.
- Mobile: `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`, `EXPO_PUBLIC_API_URL`
  (opsional).

---

### Deploy backend ke Vercel (opsional)

Backend sudah disiapkan untuk Vercel (serverless), tanpa mengubah cara
menjalankannya di lokal:

- `backend/api/index.js` adalah pintu masuk Vercel: ia mengekspor aplikasi
  Express tanpa `listen()`, dan koneksi MongoDB dibuka sekali lalu
  dipakai ulang (cached) antar-request.
- `backend/vercel.json` mengarahkan semua alamat ke entry tersebut.
- Di lokal, `npm start` tetap berperilaku sama seperti sebelumnya.
- Saat deploy, jadikan folder `backend/` sebagai Root Directory, masukkan
  semua variabel `.env` backend ke dashboard Vercel, dan tambahkan
  `NODE_ENV=production` serta `TRUST_PROXY=true`. Di MongoDB Atlas,
  buka Network Access untuk `0.0.0.0/0` (IP function Vercel selalu berubah).
- Batas gambar 4 MB menyesuaikan batas body Vercel (4,5 MB). Fallback
  gambar lokal tidak dipakai di Vercel — upload gambar selalu signed ke
  Cloudinary.
- Aplikasi HP (Android/iOS) **tidak** dideploy ke Vercel; untuk HP jalurnya
  EAS Build. Yang bisa ke Vercel hanyalah backend dan export web
  (`npx expo export --platform web`) dengan `EXPO_PUBLIC_API_URL` menunjuk
  ke backend yang sudah deploy.
- Setelah export web, jalankan `node scripts/patch-web-fonts.mjs <folder-export>`
  dari folder `mobile/` sebelum deploy. Script ini memindahkan file font
  ikon (Ionicons, dll) dari path `assets/node_modules/...` ke `assets/fonts/`
  dan mengganti URL-nya di bundle — tanpa ini Vercel CLI tidak mengupload
  font (path-nya mengandung `node_modules`) dan semua ikon tampil sebagai
  kotak kosong di production.
- Jalankan juga `node scripts/patch-web-pwa.mjs <folder-export>` supaya
  web-nya bisa di-install sebagai PWA: aset PWA ada di `mobile/public/`
  (`manifest.webmanifest`, `sw.js`, `icons/`) dan ikut ter-copy saat export;
  script ini hanya menyuntikkan link manifest + registrasi service worker
  ke `index.html`. Service worker men-cache app shell dan aset statis
  (bundle, font, ikon, gambar Cloudinary) untuk offline, tetapi **tidak**
  pernah men-cache panggilan API.

---

## 9. Struktur folder (singkat)

```text
backend/
  src/
    server.js            titik masuk: menyalakan server + semua middleware
    config/              db.js (Mongo), env.js (.env), cloudinary.js (upload signed/unsigned/lokal)
    middleware/          auth (cek login), rateLimit, upload (Multer), error
    models/              user, post, comment, notification, room, roomMessage,
                         snippet, thread, threadReply, collab
    controllers/         logika per fitur (post, user, comment, notification,
                         room, snippet, forum, collab)
    routes/              alamat API per fitur
    utils/               pagination, serialize (membentuk balasan API),
                         notification, regex, sanitize, username, adminAuth
  uploads/               gambar fallback lokal (hanya development, tidak masuk git)

mobile/
  src/app/               semua layar: (tabs)=Home/Rooms/Forum/Collab/Profil,
                         (auth)=sign-in, compose, edit-profile, post detail,
                         search, notifications, room/[slug], room-new,
                         snippet/[id], snippet-new, forum/[id], forum-new,
                         collab-new, sso-callback
  src/components/        komponen tampilan: PostCard, UserRow, FollowButton,
                         Avatar, CodeBlock, DevoraLogo, dll
  src/constants/         theme (palet Devora), devora (TOPICS, CODE_LANGUAGES)
  hooks/                 usePost, useCreatePost, useFollow, useSearch,
                         useCurrentUser, useRooms, useSnippets, useForum, useCollab, dll
  utils/                 api.ts (semua panggilan ke backend), types, format, errors
  lib/                   jembatan Clerk khusus web
  assets/images/         gambar/icon bawaan aplikasi
```

### Deploy frontend web ke Vercel

Export web dan deploy dari folder `mobile/` dengan `EXPO_PUBLIC_API_URL`
menunjuk ke backend production (`https://twittclone-kappa.vercel.app/api`):

```bash
npx expo export --platform web --output-dir twittclone-web --clear
node scripts/patch-web-fonts.mjs twittclone-web
node scripts/patch-web-pwa.mjs twittclone-web
# tulis vercel.json (rewrite SPA) tanpa BOM di dalam folder twittclone-web
# link folder deploy ke project Vercel "devora" agar tidak salah project
npx --yes vercel@latest link --project devora --yes
npx --yes vercel@latest deploy --prod --yes
```

Frontend production berjalan di `https://devoraa-app.vercel.app`
(project Vercel: `devora`; alias lama `https://twittclone-web.vercel.app`
masih aktif). Domain `devoraa.vercel.app` sudah dipakai project Vercel
orang lain sehingga tidak bisa diklaim. Backend production berjalan di
`https://twittclone-kappa.vercel.app/api` (project Vercel: `devora-api`,
auto-deploy dari repo GitHub).

---

## 10. Catatan perbaikan penting (riwayat)

Bagian ini mencatat beberapa bug nyata yang pernah terjadi dan penyebabnya,
supaya tidak terulang:

1. **Post teks selalu `500`.** Hook validasi Mongoose 9 tidak lagi
   mendukung callback `next()` — hook dibuat tanpa `next`.
2. **Update pipeline ditolak Mongoose 9.** Like, follow, dan komentar
   memakai update berbentuk pipeline; Mongoose 9 mewajibkan opsi
   `updatePipeline: true`. Tanpa itu semuanya error 500.
3. **Login Android di Expo Go nyangkut loading.** Redirect OAuth harus
   berupa URL `exp://...` yang eksplisit dan didaftarkan di allowlist
   Clerk; selain itu timeline menunggu user selesai di-sync dulu.
4. **Gambar di web gagal terkirim.** Di web, file gambar harus diubah jadi
   `Blob` asli sebelum masuk FormData; kalau tidak, yang terkirim adalah
   teks `[object Object]`.
5. **Signature Cloudinary tidak cocok.** Tanda tangan upload sekarang
   dihitung manual di server (string diurutkan alfabetis, SHA1 + secret)
   supaya tidak ada perbedaan serialisasi. Secret juga harus pasangan
   resmi dari cloud yang sama dan key-nya punya izin create/delete.
6. **Peringatan nested `<button>` di web.** `Pressable` di dalam
   `Pressable` menjadi button di dalam button di react-native-web.
   Baris user, kartu post, dan notifikasi sudah dirombak: tombol di
   dalamnya menjadi elemen terpisah, bukan anak dari area yang bisa
   ditekan.
7. **Akun sendiri muncul di search.** Backend memang mengecualikannya,
   tapi cache aplikasi dari akun sebelumnya bisa terbawa. Sekarang cache
   dibersihkan saat logout dan daftar hasil disaring lagi di aplikasi.
