# Amazon Product Binary Search Kelompok Debugging

**Frontend:** https://tugas.next-digital.my.id/

**Tugas Besar Analisis Kompleksitas Algoritma (Semester Ganjil 2026/2027)**  
Implementasi **Binary Search versi Iteratif dan Rekursif** pada data produk Amazon (harga, rating, ulasan, nama produk) yang telah diurutkan menggunakan **Merge Sort Iteratif & Rekursif**, dengan:
- **Backend**: Golang (standard library, tanpa dependency eksternal berat, cepat dan mendukung dataset 1,4 juta baris CSV)
- **Frontend**: React.js + Vite + Recharts + Lucide Icons
- **Grafik Batang Sorting (otomatis berjalan saat memuat data)**
- **Grafik Batang Searching & Tabel Perbandingan Running Time (Iteratif vs Rekursif)**

---

## Pemenuhan Syarat Tugas Besar (PDF)

| Requirement | Implementasi di Aplikasi |
|---|---|
| 1. Antar muka utama | Dashboard lengkap berbasis React.js dengan ringkasan dataset & navigasi tab |
| 2. User dapat memilih: iteratif, rekursif | Toggle `Iteratif`, `Rekursif`, atau `Bandingkan Keduanya` pada halaman pencarian |
| 3. User dapat menentukan input size | Input angka bebas + preset (`100`, `1.000`, `5.000`, `10.000`, `Max`) dan daftar ukuran input benchmark (`1, 10, 20, ..., 10000`) |
| 4. Hasil berupa tabel perbandingan running time | Tabel `Iteratif (ns)` vs `Rekursif (ns)`, jumlah langkah, kedalaman rekursi, selisih %, dan export CSV untuk laporan |
| 5. Visualisasi grafik running time | **Grafik Batang Sorting** (otomatis saat load), **Grafik Batang Searching**, plus opsi **Grafik Garis** & **Langkah vs log₂(n)** |
| Skenario Best / Average / Worst Case | Tersedia pilihan `Best Case`, `Average Case`, `Worst Case`, dan `Semua Skenario` |

---

## Struktur Folder

```text
Kelompok-Debugging-AKA/
├── backend/
│   ├── main.go               # Entry point server HTTP (:8080) + auto-load & auto-sort
│   ├── models/models.go      # Struct Product (skema Kaggle) & payload API
│   ├── algorithms/
│   │   ├── sort.go           # Merge Sort Iteratif (bottom-up) & Rekursif (top-down)
│   │   └── search.go         # Binary Search Iteratif & Rekursif + benchmark runner
│   ├── dataset/store.go      # Parser CSV Kaggle (1.4M rows), generator simulasi, pre-sorted index
│   └── handlers/handlers.go  # REST API endpoints + CORS
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── api.js
│   │   └── components/
│   │       ├── SortingSection.jsx    # Grafik batang sorting otomatis
│   │       ├── SearchSection.jsx     # Form pencarian + trace step-by-step
│   │       ├── BenchmarkSection.jsx  # Grafik batang searching + tabel + Big-O
│   │       ├── CatalogSection.jsx    # Katalog produk terurut
│   │       └── DatasetModal.jsx      # Upload / pilih CSV Kaggle / simulasi
│   └── vite.config.js
├── data/                     # Letakkan amazon_products.csv dari Kaggle di sini
├── .vscode/                  # Konfigurasi build & debug VS Code
├── build.bat                 # Script build penuh (React + Go) untuk Windows / Visual Studio
├── run.bat                   # Menjalankan hasil build di http://localhost:8080
└── dev.bat                   # Menjalankan mode dev (:8080 + :5173)
```

---

## Cara Menggunakan Dataset Kaggle (1,4 Juta Produk)

1. Unduh dataset dari Kaggle:
   https://www.kaggle.com/datasets/asaniczka/amazon-products-dataset-2023-1-4m-products
2. Ekstrak file `amazon_products.csv` (dan opsional `amazon_categories.csv`).
3. Anda bisa memuatnya dengan 3 cara:
   - **Otomatis**: Letakkan `amazon_products.csv` di dalam folder `data/`, lalu jalankan aplikasi.
   - **Upload dari Web**: Klik tombol **Ganti / Upload Dataset Kaggle** di pojok kanan atas → pilih tab **Upload CSV**.
   - **Path Lokal**: Pilih tab **Path Lokal** → masukkan path lengkap file CSV di komputer Anda.
   - *(Tip RAM)*: Anda dapat mengatur batas baris (`maxRows`), misalnya `100000` untuk uji cepat atau `0` untuk memuat seluruh ~1,4 juta baris.

Jika `amazon_products.csv` belum ada di `data/`, aplikasi akan meminta pengguna untuk memuat 'amazon_products.csv' (`asin,title,imgUrl,productURL,stars,reviews,price,listPrice,category_id,isBestSeller,boughtInLastMonth`) sehingga langsung bisa dijalankan.

---

## Cara Build & Menjalankan (Microsoft Visual Studio / VS Code)

### Opsi 1: Microsoft Visual Studio (Open Folder)
1. Buka **Microsoft Visual Studio** → **Open a local folder** → pilih folder `Kelompok-Debugging-AKA
`.
2. Buka **Developer PowerShell / Developer Command Prompt** di dalam Visual Studio (`View` → `Terminal`).
3. Jalankan:
   ```cmd
   .\build.bat
   .\run.bat
   ```
4. Aplikasi otomatis terbuka di `http://localhost:8080`.

### Opsi 2: Visual Studio Code
1. Buka folder `Kelompok-Debugging-AKA` di VS Code.
2. Tekan **`Ctrl + Shift + B`** untuk menjalankan task default **Build All (Full Stack)** (otomatis mem-build React `frontend/dist` lalu mengompilasi `backend/amazon-search.exe`).
3. Jalankan `.\run.bat` atau task **Run Production Server**, lalu buka `http://localhost:8080`.

### Opsi 3: Mode Development (Hot Reload)
Jalankan `dev.bat` atau buka dua terminal:
```powershell
# Terminal 1 (Backend Go)
cd backend
go run .

# Terminal 2 (Frontend React)
cd frontend
npm.cmd run dev
```
*(Catatan Windows PowerShell: gunakan `npm.cmd` bila `npm` diblokir oleh Execution Policy.)*

---

## Ringkasan Kompleksitas Algoritma (Bahan Laporan)

### Binary Search

- Binary Search membagi ruang pencarian menjadi dua pada setiap iterasi.
- Data harus sudah terurut sebelum pencarian dijalankan.
- Kasus terbaik: nilai yang dicari berada tepat pada indeks tengah, dengan waktu $O(1)$.
- Kasus rata-rata dan terburuk: ruang pencarian terus menyusut, dengan waktu $O(\log n)$.
- Versi iteratif menggunakan ruang tambahan $O(1)$.
- Versi rekursif menggunakan call stack dengan ruang $O(\log n)$.

### Merge Sort

- Merge Sort membagi data menjadi dua bagian, mengurutkan setiap bagian, lalu menggabungkannya.
- Waktu pada kasus terbaik, rata-rata, dan terburuk adalah $O(n \log n)$.
- Versi iteratif menggunakan $O(n)$ memori tambahan.
- Versi rekursif menggunakan $O(n)$ buffer gabungan dan $O(\log n)$ call stack.

| Algoritma | Kasus Terbaik | Kasus Rata-rata | Kasus Terburuk | Kompleksitas Ruang |
|---|---|---|---|---|
| **Binary Search Iteratif** | $O(1)$ | $O(\log n)$ | $O(\log n)$ | $O(1)$ |
| **Binary Search Rekursif** | $O(1)$ | $O(\log n)$ | $O(\log n)$ | $O(\log n)$ (call stack) |
| **Merge Sort Iteratif** | $O(n \log n)$ | $O(n \log n)$ | $O(n \log n)$ | $O(n)$ |
| **Merge Sort Rekursif** | $O(n \log n)$ | $O(n \log n)$ | $O(n \log n)$ | $O(n) + O(\log n)$ |

---

## Deployment Terpisah: VPS dan cPanel

### Backend pada VPS

1. Build backend:
   ```bash
   cd backend
   go build -o amazon-search .
   ```
2. Jalankan dengan environment:
   ```bash
   PORT=8080 \
   CORS_ALLOWED_ORIGINS=https://domain-frontend.com \
   MAX_ROWS=100000 \
   ./amazon-search
   ```
3. Pastikan reverse proxy (Nginx/Apache) meneruskan `/api` ke backend port `8080`.
4. Jangan menyertakan path `/api` pada `CORS_ALLOWED_ORIGINS`; nilainya hanya origin domain frontend.

### Frontend pada cPanel

1. Buat `frontend/.env.production`:
   ```env
   VITE_API_BASE=https://domain-backend.com
   ```
2. Build:
   ```bash
   cd frontend
   npm.cmd run build
   ```
3. Upload seluruh isi `frontend/dist/` ke folder publik cPanel, misalnya `public_html/`.
4. File `.htaccess` sudah disertakan agar aset dan fallback halaman tetap bekerja.
5. Jika frontend ditempatkan di subfolder, upload `dist/` ke subfolder tersebut dan tetap gunakan `VITE_API_BASE` sebagai origin backend.

---

## Menjalankan Backend dengan systemd

Gunakan environment file, bukan menulis `CORS_ALLOWED_ORIGINS` pada `ExecStart` atau command `systemctl`.

1. Siapkan aplikasi dan user sistem:
   ```bash
   sudo useradd --system --home /opt/amazon-search --shell /usr/sbin/nologin amazon-search
   sudo mkdir -p /opt/amazon-search/data /etc/amazon-search
   sudo chown -R amazon-search:amazon-search /opt/amazon-search
   ```

2. Build binary Linux dari komputer Windows atau VPS:
   ```bash
   GOOS=linux GOARCH=amd64 go build -C backend -o ../amazon-search-linux .
   ```

3. Salin binary, unit systemd, dan folder data:
   ```bash
   sudo install -m 0755 amazon-search-linux /opt/amazon-search/amazon-search
   sudo install -m 0644 backend/amazon-search.service /etc/systemd/system/amazon-search.service
   sudo cp backend/.env.example /etc/amazon-search/amazon-search.env
   sudo chown root:amazon-search /etc/amazon-search/amazon-search.env
   sudo chmod 0640 /etc/amazon-search/amazon-search.env
   ```

4. Edit `/etc/amazon-search/amazon-search.env`:
   ```env
   PORT=8080
   CORS_ALLOWED_ORIGINS=https://domain-frontend.com
   MAX_ROWS=100000
   ```

5. Aktifkan service:
   ```bash
   sudo systemctl daemon-reload
   sudo systemctl enable --now amazon-search
   sudo systemctl status amazon-search
   sudo journalctl -u amazon-search -n 100 --no-pager
   ```

6. Jangan tambahkan data rahasia ke repository. Restart setelah environment berubah:
   ```bash
   sudo systemctl restart amazon-search
   ```

Unit [amazon-search.service](backend/amazon-search.service) menggunakan `EnvironmentFile=/etc/amazon-search/amazon-search.env`, bekerja di `/opt/amazon-search`, dan menjalankan process sebagai user `amazon-search`.

---

## Referensi

[1] E. Demaine, J. Ku, and J. Solomon, “Introduction to Algorithms,” MIT OpenCourseWare, 2020. [Online]. Tersedia: [https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/). [Diakses: 19 Desember 2026].

[2] Wikipedia contributors, “Binary search,” Wikipedia, The Free Encyclopedia. [Online]. Tersedia: [https://en.wikipedia.org/wiki/Binary_search](https://en.wikipedia.org/wiki/Binary_search). [Diakses: 19 Desember 2026].

[3] Wikipedia contributors, “Merge sort,” Wikipedia, The Free Encyclopedia. [Online]. Tersedia: [https://en.wikipedia.org/wiki/Merge_sort](https://en.wikipedia.org/wiki/Merge_sort). [Diakses: 19 Desember 2026].

[4] A. Asaniczka, “Amazon Products Dataset 2023,” Kaggle, 2023. [Online]. Tersedia: [https://www.kaggle.com/datasets/asaniczka/amazon-products-dataset-2023-1-4m-products](https://www.kaggle.com/datasets/asaniczka/amazon-products-dataset-2023-1-4m-products). [Diakses: 19 Desember 2026].

[5] The Go Authors, “The Go Programming Language Specification,” 2026. [Online]. Tersedia: [https://go.dev/ref/spec](https://go.dev/ref/spec). [Diakses: 19 Desember 2026].

[6] Meta Platforms, Inc., “React Learn,” 2026. [Online]. Tersedia: [https://react.dev/learn](https://react.dev/learn). [Diakses: 19 Desember 2026].

[7] ThemeWagon, “Mantis Vue: Vue3 TypeScript Admin Dashboard,” 2026. [Online]. Tersedia: [https://mantisdashboard.com/vue/](https://mantisdashboard.com/vue/). [Diakses: 19 Desember 2026].
