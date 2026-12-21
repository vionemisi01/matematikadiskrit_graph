# HOSPITAL SHIFT SCHEDULER
### Sistem Penjadwalan Shift Dokter & Perawat Menggunakan Graph Coloring (Greedy Largest Degree First)

Proyek Mini Project EAS **Matematika Diskrit (MATDIS)** yang mengimplementasikan pemodelan **Graph Coloring** dan algoritma **Greedy Largest Degree First (Welsh–Powell)** untuk penjadwalan shift tenaga medis rumah sakit secara deterministik, interaktif, dan tervalidasi.

---

## Deskripsi & Tujuan Project

Penjadwalan tenaga medis rumah sakit memiliki banyak batasan (*constraints*) seperti konflik waktu antarshift, jeda istirahat minimum (terutama setelah shift malam yang melewati tengah malam), kualifikasi unit, ketersediaan staf, serta batas beban kerja mingguan.

Tujuan aplikasi ini adalah:
1. Memodelkan kebutuhan posisi shift rumah sakit sebagai **Conflict Graph** terpisah untuk Dokter dan Perawat.
2. Menyelesaikan penugasan staf menggunakan algoritma **Greedy Largest Degree First (Welsh–Powell)**.
3. Menyediakan dashboard interaktif untuk menelusuri dataset, memvisualisasikan graf dengan **React Flow**, memantau proses algoritma tahap demi tahap, dan mengaudit validitas jadwal.

---

## Konsep Graph Coloring

Aplikasi membangun **dua conflict graph terpisah** (Dokter dan Perawat tidak pernah digabung dalam satu kumpulan kandidat):

- **Vertex (Simpul)**: Satu posisi penugasan shift yang harus diisi (hasil ekspansi `required_count`), misalnya:
  - `Dokter – IGD – 2027-01-04 – Pagi – Slot 1`
  - `Perawat – ICU – 2027-01-04 – Pagi – Slot 1`
  - `Perawat – ICU – 2027-01-04 – Pagi – Slot 2`
- **Edge (Sisi)**: Menghubungkan dua vertex apabila kedua posisi tidak boleh diisi oleh staf yang sama karena waktunya bertumpang tindih (*overlap*) atau melanggar jeda istirahat minimum 11 jam (termasuk pergantian tanggal pada shift malam `23:00–07:00`).
- **Color (Warna)**: Identitas staf (`staff_id`) yang ditugaskan pada vertex tersebut.

---

## Algoritma Greedy (Largest Degree First / Welsh–Powell)

1. Membaca seluruh dataset CSV dari `public/data/`.
2. Mengembangkan setiap baris `shift_requirements.csv` menjadi vertex individual sesuai `required_count`.
3. Memisahkan vertex **Dokter** (63 posisi) dan **Perawat** (126 posisi).
4. Membentuk edge konflik berdasarkan overlap waktu dan jeda istirahat minimum 11 jam.
5. Menghitung **degree** setiap vertex.
6. Mengurutkan vertex dari **degree terbesar ke terkecil** (tie-breaker deterministik berdasarkan waktu mulai, unit, slot, dan ID).
7. Untuk setiap vertex, memeriksa seluruh kandidat staf yang memenuhi seluruh constraint:
   - Profesi sesuai (`Dokter` / `Perawat`).
   - Memiliki kualifikasi unit pada `staff_qualifications.csv`.
   - Tersedia (`is_available = True`) pada `availability.csv`.
   - Tidak memiliki jadwal lain yang bertabrakan atau melanggar minimal istirahat 11 jam.
   - Belum melebihi maksimal 5 shift per minggu.
   - Tidak melebihi maksimal 5 hari kerja berturut-turut.
8. Memilih kandidat layak dengan jumlah penugasan paling sedikit (pemerataan beban kerja), lalu menetapkan `staff_id` sebagai warna vertex.
9. Jika tidak ada kandidat layak, vertex diberi status `UNFILLED` tanpa melanggar aturan.
10. Menjalankan validasi akhir terhadap seluruh hasil penjadwalan.

---

## Struktur Folder

```text
matematikadiskrit_graph/
├── public/
│   └── data/
│       ├── availability.csv
│       ├── README.md
│       ├── scheduling_rules.csv
│       ├── shift_requirements.csv
│       ├── staff.csv
│       └── staff_qualifications.csv
├── src/
│   ├── algorithms/
│   │   ├── graphBuilder.js
│   │   ├── greedyColoring.js
│   │   └── validation.js
│   ├── components/
│   │   └── Sidebar.jsx
│   ├── pages/
│   │   ├── AvailabilityPage.jsx
│   │   ├── GraphPage.jsx
│   │   ├── OverviewPage.jsx
│   │   ├── QualificationsPage.jsx
│   │   ├── RequirementsPage.jsx
│   │   ├── SchedulePage.jsx
│   │   ├── SimulationPage.jsx
│   │   ├── StaffPage.jsx
│   │   └── ValidationPage.jsx
│   ├── styles/
│   │   └── index.css
│   ├── utils/
│   │   ├── csvLoader.js
│   │   └── timeUtils.js
│   ├── App.jsx
│   └── main.jsx
├── tests/
│   └── testAlgorithm.mjs
├── index.html
├── package.json
├── vercel.json
└── vite.config.js
```

---

## Cara Menjalankan Aplikasi

Pastikan **Node.js** dan **npm** sudah terpasang.

```bash
# 1. Instalasi dependensi
npm install

# 2. Menjalankan server pengembangan
npm run dev

# 3. Menguji algoritma terhadap dataset asli
npm run test:algo

# 4. Build produksi
npm run build
```

---

## Cara Deployment (GitHub & Vercel)

1. Push seluruh perubahan ke repository GitHub `https://github.com/vionemisi01/matematikadiskrit_graph` (pastikan `node_modules/` dan `dist/` tetap diabaikan oleh `.gitignore`).
2. Hubungkan repository tersebut di dashboard **Vercel**.
3. Gunakan preset **Vite** (`Build Command: npm run build`, `Output Directory: dist`).
4. File `vercel.json` sudah disediakan untuk mendukung routing SPA.

---

## Sumber Dataset

Dataset sintetis **HospitalShiftScheduler_Synthetic_Dataset** ditempatkan di `public/data/`:
- Periode: **4–10 Januari 2027** (7 hari)
- Tenaga medis: **45 staf** (15 Dokter, 30 Perawat)
- Unit: **IGD**, **ICU**, **Rawat Inap**
- Total kebutuhan: **189 posisi penugasan** (63 Dokter + 126 Perawat)
