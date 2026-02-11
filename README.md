# khgt-hisabmu-js-html-api-300tahun
JavaScript library untuk konversi tanggal Masehi &lt;-> Hijriyah KHGT berbasis data 300 tahun, mendukung mode offline (single HTML), browser, dan Node.js API.
# KHGT JavaScript Calendar

[![JavaScript](https://img.shields.io/badge/language-JavaScript-f7df1e.svg)](https://developer.mozilla.org/docs/Web/JavaScript)
[![Offline Ready](https://img.shields.io/badge/offline-ready-2ea44f.svg)](#mode-penggunaan)
[![Data](https://img.shields.io/badge/data-KHGT%20300%20tahun-blue.svg)](#cakupan-data)

Library JavaScript untuk konversi tanggal:
- Masehi -> Hijriyah KHGT
- Hijriyah KHGT -> Masehi
- `dayOfYear` (hari ke-berapa dalam tahun Masehi)

Project ini mendukung 3 mode: single-file HTML offline, browser (HTML + JS terpisah), dan Node.js API.

## Fitur Utama
- Data KHGT 300 tahun ditanam dalam JavaScript.
- Bisa dipakai offline tanpa internet.
- Konversi dua arah (Masehi <-> KHGT).
- Fungsi siap pakai untuk website (`window.KHGT`).
- Versi backend Node.js untuk endpoint API HTTP.

## Cakupan Data
- Data sumber: `300thnKHGTtgl.csv`
- Rentang Hijriyah KHGT: `1447` s/d `1747`
- Rentang Masehi otomatis tersedia via:
  - Browser: `KHGT.range`
  - Node: endpoint `GET /api/range`

## Struktur Project
```text
.
|-- 300thnKHGTtgl.csv
|-- khgt-offline.html
|-- khgt-api.js
|-- server.js
|-- js off line browser/
|   |-- khgt-browser.js
|   |-- khgt-demo.html
|-- README.md
```

## Mode Penggunaan

### 1) Single File HTML (offline, paling praktis)
File:
- `khgt-offline.html`

Cara pakai:
1. Buka file `khgt-offline.html` langsung di browser.
2. Selesai. Semua data + fungsi sudah ada dalam satu file.

### 2) Browser (HTML + JS terpisah)
File:
- `js off line browser/khgt-browser.js`
- `js off line browser/khgt-demo.html`

Cara pakai:
1. Letakkan HTML dan JS di folder yang sama (atau sesuaikan path script).
2. Muat script:

```html
<script src="./khgt-browser.js"></script>
```

Fungsi global yang tersedia:
- `KHGT.dayOfYear("YYYY-MM-DD")`
- `KHGT.getKhgtHijriByGregorian("YYYY-MM-DD")`
- `KHGT.getGregorianByKhgtHijri({ year, month, day })`
- `KHGT.range`

Contoh integrasi di website:
```html
<script src="./khgt-browser.js"></script>
<script>
  const masehi = "2026-02-11";
  const h = KHGT.getKhgtHijriByGregorian(masehi);
  document.getElementById("hasil").textContent =
    `${masehi} = ${h.hijriKhgt.day} ${h.hijriKhgt.monthName} ${h.hijriKhgt.year} KHGT`;
</script>
```

### 3) Node.js (fungsi + HTTP API)
File:
- `khgt-api.js`
- `server.js`

Contoh pakai fungsi:
```js
const { KhgtCalendarApi } = require("./khgt-api");
const api = KhgtCalendarApi.fromCsvFile("./300thnKHGTtgl.csv");

console.log(api.dayOfYear("2026-02-11"));
console.log(api.getKhgtHijriByGregorian("2026-02-11"));
```

Jalankan server API:
```bash
node server.js
```

Endpoint:
- `GET /api/range`
- `GET /api/dayofyear?date=2026-02-11`
- `GET /api/khgt?date=2026-02-11`

## Contoh Output Ringkas
`KHGT.getKhgtHijriByGregorian("2026-02-11")` menghasilkan objek:
- `gregorian` (date, year, month, day, dayOfYear, julianDay)
- `hijriKhgt` (date, year, month, monthName, day, dayOfYear, totalDaysInMonth)
- `source` (`jdStartKhgt`)

## Catatan
- Format tanggal Masehi: `YYYY-MM-DD`.
- Jika tanggal di luar cakupan data, fungsi akan melempar error.
- Untuk repository publik, disarankan rename folder `js off line browser` menjadi nama tanpa spasi (mis. `browser`).

## Rencana Lanjutan (Opsional)
- Publish ke npm sebagai package `khgt-calendar`.
- Tambah unit test untuk validasi konversi batas tanggal.
- Tambah build minified untuk browser.

## Kontribusi
Pull request dan issue sangat terbuka.  
Sertakan contoh tanggal input dan output yang diharapkan saat melaporkan bug.

## Lisensi
Tentukan lisensi yang diinginkan (mis. MIT) saat repo dipublikasikan.
