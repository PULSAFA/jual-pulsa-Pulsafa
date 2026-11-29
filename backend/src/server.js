require("dotenv").config();
const express = require("express");
const cors = require("cors");
const crypto = require("crypto");

const app = express();
app.use(cors({ origin: process.env.ALLOWED_ORIGIN || "*" }));
app.use(express.json({ limit: "32kb" }));

const PORT = process.env.PORT || 3000;
const USERNAME = process.env.DIGIFLAZZ_USERNAME;
const API_KEY = process.env.DIGIFLAZZ_API_KEY;
const BASE_URL = "https://api.digiflazz.com/v1";

function md5(value) {
  return crypto.createHash("md5").update(value).digest("hex");
}
function requireAppToken(req, res, next) {
  const expected = process.env.PULSAFA_API_TOKEN;
  const supplied = (req.headers.authorization || "").replace(/^Bearer\\s+/i, "");
  if (!expected || supplied !== expected) {
    return res.status(401).json({ success: false, message: "Akses tidak diizinkan." });
  }
  next();
}
function requireCredentials(req, res, next) {
  if (!USERNAME || !API_KEY) {
    return res.status(503).json({
      success: false,
      message: "Layanan transaksi belum dikonfigurasi oleh administrator."
    });
  }
  next();
}
async function digiflazz(payload) {
  const response = await fetch(BASE_URL + "/transaction", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  const data = await response.json();
  if (!response.ok) throw new Error("Penyedia transaksi tidak dapat dihubungi.");
  return data;
}

app.get("/health", (req, res) => {
  res.json({ ok: true, app: "PULSAFA API", providerConfigured: Boolean(USERNAME && API_KEY) });
});

// Product catalog: request the official price list; credentials stay on the server.
app.get("/api/products", requireCredentials, async (req, res) => {
  try {
    const sign = md5(USERNAME + API_KEY + "pricelist");
    const response = await fetch(BASE_URL + "/price-list", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cmd: "prepaid", username: USERNAME, sign })
    });
    const data = await response.json();
    if (!response.ok || data.data === undefined) {
      return res.status(502).json({ success: false, message: "Katalog produk belum dapat dimuat." });
    }
    const products = (data.data || []).map((p) => ({
      buyerSkuCode: p.buyer_sku_code,
      productName: p.product_name,
      category: p.category,
      brand: p.brand,
      type: p.type,
      sellerName: p.seller_name,
      price: p.price,
      buyerProductStatus: p.buyer_product_status,
      sellerProductStatus: p.seller_product_status,
      description: p.desc
    }));
    res.json({ success: true, products });
  } catch (error) {
    res.status(502).json({ success: false, message: "Gagal mengambil katalog produk." });
  }
});

// Create a prepaid transaction. The app must send its own unique refId.
app.post("/api/transactions", requireAppToken, requireCredentials, async (req, res) => {
  const { buyerSkuCode, customerNo, refId } = req.body || {};
  if (!buyerSkuCode || !customerNo || !refId ||
      !/^[A-Za-z0-9_-]{6,50}$/.test(String(refId))) {
    return res.status(400).json({
      success: false,
      message: "Kode produk, nomor tujuan, dan refId yang valid wajib diisi."
    });
  }
  try {
    const payload = {
      username: USERNAME,
      buyer_sku_code: String(buyerSkuCode),
      customer_no: String(customerNo),
      ref_id: String(refId),
      sign: md5(USERNAME + API_KEY + String(refId))
    };
    const result = await digiflazz(payload);
    const d = result.data || {};
    res.json({
      success: true,
      transaction: {
        refId: d.ref_id || refId,
        status: d.status || "Unknown",
        message: d.message || "Permintaan transaksi diterima.",
        buyerSkuCode: d.buyer_sku_code,
        customerNo: d.customer_no,
        price: d.price,
        sn: d.sn || null
      }
    });
  } catch (error) {
    res.status(502).json({ success: false, message: "Transaksi belum dapat diproses. Silakan cek status sebelum mencoba ulang." });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log("PULSAFA API listening on port " + PORT);
});