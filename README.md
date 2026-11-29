# PULSAFA

Aplikasi Android untuk penjualan pulsa dan produk digital dengan backend Node.js yang menjadi penghubung aman ke Digiflazz.

## Struktur
- `backend/`: API Node.js untuk katalog dan transaksi Digiflazz.
- Aplikasi Android akan ditambahkan pada tahap berikutnya.

## Deploy backend ke Render
1. Buat **Web Service** dari repository ini.
2. Root Directory: `backend`
3. Runtime: Node
4. Build Command: `npm install`
5. Start Command: `npm start`
6. Tambahkan Environment Variables di Render:
   - `DIGIFLAZZ_USERNAME`
   - `DIGIFLAZZ_API_KEY`
   - `ALLOWED_ORIGIN` (sementara boleh `*` saat pengujian)
7. Deploy, lalu cek alamat layanan ditambah `/health`.

**Penting:** Jangan masukkan API key atau secret Digiflazz ke APK, GitHub, atau chat. Simpan hanya di Environment Variables Render.

## API
- `GET /health` — pemeriksaan server.
- `GET /api/products` — katalog produk prabayar.
- `POST /api/transactions` — membuat transaksi prabayar.

Transaksi sungguhan memerlukan akun Digiflazz aktif, saldo, konfigurasi Render, dan pengujian menggunakan produk/nomor yang benar.