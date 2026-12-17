/**
 * Test endpoint baca Master Data.
 *
 * DB dimock supaya test ini bisa dijalankan tanpa menulis ke Supabase live.
 * Yang diuji adalah kontrak respons dan pengelompokan varian/invoice; SQL
 * live tetap diverifikasi read-only setelah endpoint dipasang.
 */
jest.mock('../db', () => ({
  query: jest.fn(),
}));

const db = require('../db');

describe('GET /api/master-data', () => {
  const express = require('express');
  let server;

  const call = async (auth = true) => {
    const port = server.address().port;
    const response = await fetch(`http://127.0.0.1:${port}/master-data`, {
      headers: auth ? { 'x-test-user': '1' } : {},
    });
    return { status: response.status, body: await response.json() };
  };

  beforeAll(async () => {
    process.env.AUTO_LOGIN = '';
    const app = express();
    app.use((req, res, next) => {
      req.session = req.headers['x-test-user'] ? { userId: 1, username: 'fany', role: 'admin' } : {};
      next();
    });
    app.use('/master-data', require('../features/master-data/backend/routes'));
    await new Promise((resolve) => {
      server = app.listen(0, resolve);
    });
  });

  afterAll(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  beforeEach(() => {
    db.query.mockReset();
    db.query.mockImplementation(async (sql) => {
      if (sql.includes('FROM raw_material_variants')) {
        return { rows: [{ id: 101, raw_material_id: 10, nama_varian: 'Black', stok: 5, satuan: 'yard' }] };
      }
      if (sql.includes('FROM raw_materials rm')) {
        return {
          rows: [{
            id: 10, kode_bahan: 'KB-10', nama: 'Kain Uji', tipe: 'kain', jenis: 'roll',
            satuan: 'yard', stok: 5, lokasi: 'Gudang', foto_path: 'kain.jpg',
            harga_terakhir: 100, created_at: '2026-12-01', updated_at: '2026-12-02',
          }],
        };
      }
      if (sql.includes('FROM purchase_order_items')) {
        return { rows: [{ id: 501, raw_material_id: 10, nama: 'Kain Uji' }] };
      }
      if (sql.includes('FROM material_batches')) {
        return { rows: [{ id: 1, raw_material_id: 10, qty_sisa: 5, harga_satuan: 100, tgl_masuk: '2026-12-01' }] };
      }
      if (sql.includes('FROM shipment_invoices')) {
        return {
          rows: [{
            id: 711, shipment_id: 71, nama_supplier: 'Supplier', sku_supplier: 'SUP-1',
            qty: 10, harga_per_pcs: 100, mata_uang: 'THB', kurs: 400,
            subtotal_idr: 400000, nama_product: 'Produk', design_code: 'CSC-1', gram_per_pcs: 100,
          }],
        };
      }
      if (sql.includes('FROM shipments')) {
        return {
          rows: [{
            id: 71, kode_shipment: 'SH-1', tgl_kirim: '2026-12-01',
            freight_forwarder: 'Logistik', no_invoice_logistic: 'INV-1',
            harga_per_kg: 10000, total_kg: 2, total_pcs: 10,
          }],
        };
      }
      throw new Error(`SQL tidak dikenal: ${sql}`);
    });
  });

  test('tanpa session -> 401', async () => {
    const { status, body } = await call(false);
    expect(status).toBe(401);
    expect(body.ok).toBe(false);
  });

  test('mengembalikan material, transaksi, batch FIFO, dan shipment terkelompok', async () => {
    const { status, body } = await call();
    expect(status).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.data.materials[0].variants).toEqual([
      { id: 101, nama_varian: 'Black', stok: 5, satuan: 'yard' },
    ]);
    expect(body.data.transactions).toHaveLength(1);
    expect(body.data.batches).toHaveLength(1);
    expect(body.data.shipments[0].invoices).toHaveLength(1);
    expect(body.data.shipments[0].invoices[0].mata_uang).toBe('THB');
  });

  test('endpoint hanya membaca database', async () => {
    await call();
    const sql = db.query.mock.calls.map(([query]) => query).join('\n');
    expect(sql).not.toMatch(/\b(INSERT|UPDATE|DELETE|CREATE|ALTER|DROP|TRUNCATE)\b/i);
  });
});
