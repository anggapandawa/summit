# SUBMISSION — SUMMIT for Reddit's Game of the Day Hackathon 2026

> Status: **code complete, tested, NOT submitted.** Everything below the
> "Yang butuh aa" line needs aa's Reddit account — nothing was logged in,
> uploaded, or published by the agent.

## Ringkasan proyek

- **Nama game:** SUMMIT — the daily number trail
- **Repo lokal:** `~/workspace/bounty-hunt/reddit-game-of-the-day/`
  (app name `summit-daily-game`)
- **Hackathon:** Reddit's Game of the Day Hackathon 2026 —
  https://redditgameofday2026.devpost.com/
- **Deadline submit:** **8 Des 2026 18:00 PT = 9 Des 2026 09:00 WIB**
- **Hadiah yang diincar:** Best Daily Game **$15.000** (plus 10× Honorable
  Mention $1.000 kalau tidak menang utama)
- **Eligibility:** solo, Indonesia tidak dilarang (cek rules — daftar
  pengecualian: Brazil, Quebec, Rusia, Krimea, Kuba, Iran, Korea Utara,
  Suriah, negara OFAC; Indonesia tidak ada di daftar)

## Draf submission Devpost (copy-paste saat submit)

**Project name:** SUMMIT — the daily number trail

**Tagline:** A new number trail every day: climb from Base Camp to the
Summit with exactly the target — in 12 steps or fewer.

**Description (English, untuk form Devpost):**

> SUMMIT is a daily number-trail puzzle built on Devvit Web. Every day a
> new 6×6 mountain of numbers appears (seeded by the UTC date, so everyone
> plays the same trail). You start at Base Camp and must reach the Summit
> in 12 steps or fewer, landing with a total of exactly the day's target —
> no more, no less. Move orthogonally, never revisit a tile, and watch out:
> overshoot the target and the trail busts.
>
> Features:
>
> - One fresh, guaranteed-solvable puzzle every day (solution-first
>   generation) — ~2 minutes to play
> - Streaks, scoring, and a daily leaderboard (Devvit Redis)
> - Hints that keep you on a winning route
> - Wordle-style emoji trail to share and compare routes in the comments
> - Unlimited practice mode with random trails
> - Fully playable offline — the game never breaks if the server is down
>
> Built with React 19, Vite, Hono, and Tailwind CSS 4 on Devvit Web.
> No paid services, no API keys, no third-party data.

**Built with:** Devvit Web, React, Vite, Hono, Tailwind CSS, TypeScript,
Redis (Devvit)

**Try it out links (isi setelah langkah aa di bawah):**

- App listing: `https://developers.reddit.com/apps/summit-daily-game`
- Demo post: _(link post Reddit di subreddit test, <200 member, publik)_
- Video demo (opsional, <1 menit): _(link YouTube/Vimeo publik)_
- Public repo (opsional): _(link GitHub — perlu push dulu, lihat catatan)_

---

## Yang butuh aa — langkah demi langkah (klik terakhir)

Lakukan berurutan. Estimasi total: ~30–45 menit + waktu render/upload video.

### 1. Akun Reddit + Devvit (5 menit)

1. Buka https://www.reddit.com/ — login dengan akun Reddit aa (atau buat
   akun baru gratis kalau belum punya).
2. Buka https://developers.reddit.com/ — sign up / hubungkan akun Reddit
   aa (gratis, ini yang membuat akun Devvit).
3. Di terminal, di folder proyek:
   ```bash
   cd ~/workspace/bounty-hunt/reddit-game-of-the-day
   npm run login
   ```
   Ikuti alur OAuth di browser (login Reddit aa). Ini mengaitkan CLI
   Devvit dengan akun aa — **jangan berikan password/kode ke siapa pun,
   ketik sendiri di browser aa.**

### 2. Playtest (10 menit)

```bash
npm run dev
```

- Perintah ini membuat test subreddit otomatis dan menampilkan URL seperti
  `reddit.com/r/<nama>_dev/?playtest=summit-daily-game`.
- Buka URL itu di browser, mainkan gamenya: cek grid tampil, target hari
  ini benar, tap tile berfungsi, menang/kalah berfungsi, leaderboard
  tampil (mungkin kosong dulu — wajar).
- Kalau ada error, catat pesan errornya dan kabari Muse — jangan lanjut
  ke upload sebelum playtest jalan mulus.
- Berhenti dengan `Ctrl+C` saat selesai.

### 3. Upload + klaim nama app (5 menit)

```bash
npm run deploy
```

- Ini menjalankan type-check + lint + `devvit upload`.
- Kalau nama `summit-daily-game` sudah dipakai orang lain, upload akan
  gagal — ganti nama di `devvit.json` (`"name"`) dan `package.json`,
  lalu `npm run build` dan `npm run deploy` lagi.
- Setelah berhasil, buka
  `https://developers.reddit.com/apps/summit-daily-game` dan pastikan
  app terdaftar.

### 4. Subreddit test + demo post (10 menit)

Rules mewajibkan demo post di **subreddit publik dengan <200 member**
(atau install app `devvit-dev-bot` supaya admin bisa bergabung).

1. Buat subreddit baru yang publik (atau pakai subreddit kecil milik aa
   yang membernya <200). Contoh nama: `r/SummitDaily`.
2. Install app SUMMIT ke subreddit itu dari halaman app
   (developers.reddit.com/apps/summit-daily-game → Install).
3. Di subreddit itu, sebagai moderator, pakai menu app **"Create today's
   Summit post"** — post harian akan terbuat dengan judul
   `🏔️ SUMMIT #N — climb to exactly TARGET!`.
4. Buka post itu, mainkan gamenya sekali sampai menang (untuk memastikan
   post berjalan), lalu salin URL post — ini **link demo post** untuk
   form Devpost.

### 5. Video demo opsional <1 menit (10 menit)

- Rekam layar saat memainkan game di post demo (HP atau desktop).
- Ikuti `DEMO_SCRIPT.md` di folder proyek (durasi ±50 detik).
- Upload ke YouTube sebagai **Public** (atau Vimeo/Facebook Video) dan
  salin linknya. Judges tidak wajib menonton lebih dari 1 menit.

### 6. Submit di Devpost (10 menit)

1. Buka https://redditgameofday2026.devpost.com/ — klik **Join Hackathon**
   (buat akun Devpost gratis / login).
2. Klik **Enter a Submission**, isi:
   - Nama + deskripsi (pakai draf di atas, sesuaikan dengan hasil
     playtest — sebutkan apa yang benar-benar berfungsi).
   - **App listing:** `https://developers.reddit.com/apps/summit-daily-game`
   - **Demo post:** link post Reddit dari langkah 4.
   - **Video:** link YouTube (opsional tapi disarankan).
   - **Public repo:** kosongkan dulu kalau belum push ke GitHub
     (opsional; repo bisa di-push nanti dengan token 'Muse Push' yang
     sama seperti proyek lain — jangan push kredensial apa pun).
   - **README.md:** sudah ada di root app (`README.md` di folder proyek).
3. Submit **sebelum 9 Des 2026 09:00 WIB**. Draft bisa disimpan dulu dan
   diedit sampai deadline.

### 7. Opsional — bonus $200 + $500 (tanpa kode)

- **Feedback Award ($200 ×5):** isi survei kepuasan developer Reddit
  (form Google yang ditautkan di halaman rules Devpost) — butuh: sudah
  terdaftar di hackathon + sudah memulai Project. Satu form per peserta.
- **Devvit Helpers ($500 ×6):** bantu peserta lain di Discord Devvit /
  r/devvit selama periode submission. Tidak wajib; hanya kalau aa sempat.

---

## Checklist sebelum submit

- [ ] Playtest jalan mulus (grid, menang, kalah, hint, streak)
- [ ] `devvit upload` berhasil, app listing bisa dibuka
- [ ] Demo post ada di subreddit publik <200 member, game bisa dimainkan
- [ ] README.md ada di root app (sudah — jangan hapus)
- [ ] Video <1 menit ter-upload publik (opsional)
- [ ] Form Devpost terisi lengkap + submit sebelum 9 Des 2026 09:00 WIB

## Catatan keamanan

- Tidak ada kredensial/secrets di repo ini. Jangan tambahkan token atau
  password ke file mana pun.
- `devvit login` memakai OAuth di browser aa sendiri — agen tidak pernah
  memegang password Reddit aa.
- Kalau menang: hadiah dibayar setelah affidavit pemenang + formulir pajak
  (non-AS: W-8BEN) lengkap; dibayar max 60 hari setelah formulir diterima;
  pajak/biaya ditanggung pemenang. Tidak ada tindakan sekarang.
