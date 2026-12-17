/**
 * Smoke test Master Data: mapper sumber database -> tujuh tabel.
 *
 * Tidak menyentuh database dan tidak memakai data contoh halaman. Fixture di
 * bawah adalah bentuk respons API/kartu yang sama dengan yang diterima hook,
 * supaya tambahan Register/Progress dan batas data yang belum tersimpan
 * (bukti berkas, Kunci, kota-negara, tanggal finance) teruji sebagai perilaku,
 * bukan sekadar tipe.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const frontendDir = path.join(rootDir, 'frontend');
const gagal = [];
const ok = (l) => console.log(`  OK   ${l}`);
const salah = (l, d) => {
  gagal.push(l);
  console.log(`  GAGAL ${l} — ${d}`);
};
const cek = (label, kondisi, detail = '') => (kondisi ? ok(label) : salah(label, detail));
const dekat = (a, b) => typeof a === 'number' && Math.abs(a - b) < 0.01;

mkdirSync(path.join(frontendDir, 'node_modules', '.tmp'), { recursive: true });
const kerja = mkdtempSync(path.join(frontendDir, 'node_modules', '.tmp', 'smoke-master-'));
const nama = path.basename(kerja);
const konfig = path.join(frontendDir, `_${nama}.vite.config.ts`);
const masuk = path.join(frontendDir, `_${nama}.entry.tsx`);
const bersihkan = () => {
  rmSync(kerja, { recursive: true, force: true });
  for (const f of [konfig, masuk]) rmSync(f, { force: true });
};
process.on('exit', bersihkan);

const entri = `
import { petakanMasterData } from './src/lib/masterData';

const simpanan = (cuttingPcs = {}, kedatangan = []) => ({
  cuttingPcs,
  kedatangan,
  riwayatKembalikan: [],
  disetujuiCutting: false,
  sudahLewat: [],
  temuanTertutup: [],
});

const kartu = (id, productName, designCode, warna, tahapAkhir = {}, ongkosJahit) => ({
  id,
  stage: 'receive',
  productName,
  brand: 'CASSCA',
  workcode: 'PDFF_' + designCode + '_B-01',
  batch: 'B-01',
  kategoriVendor: 'Konveksi',
  namaVendor: 'Vendor Uji',
  dateRequest: '2026-12-17',
  pic: 'Fany',
  inisial: 'F',
  detail: {
    designCode,
    kategori: 'Top',
    dibuatOleh: 'Fany',
    tanggalDibuat: '2026-12-17',
    warna,
    labelTersedia: {},
    aksesori: [],
    kain: [],
    ...(ongkosJahit === undefined ? {} : { ongkosJahit: { perPcs: ongkosJahit } }),
  },
  tahapAkhir,
});

const register = [
  {
    id: 99,
    nama: 'Produk Baru',
    kategori: 'Top',
    tipe_produksi: 'sendiri',
    design_code: 'LVU-TOP-99',
    brand: 'CASSCA',
    harga: 100000,
    created_at: '2026-12-17T01:00:00.000Z',
    foto_path: 'produk-baru.jpg',
    varian: [
      { id: 901, warna: 'Black', warna_kode: 'BLK', size: 'M', sku: 'LVU-TOP-99-BLK-M', stok: 0, hpp_saat_ini: 0 },
      { id: 902, warna: 'Black', warna_kode: 'BLK', size: 'L', sku: 'LVU-TOP-99-BLK-L', stok: 0, hpp_saat_ini: 0 },
      { id: 903, warna: 'White', warna_kode: 'WHT', size: 'M', sku: 'LVU-TOP-99-WHT-M', stok: 0, hpp_saat_ini: 0 },
    ],
    marketplaces: [],
    bom: [
      ...[901, 902].map((variant_id, i) => ({
        id: 1 + i, variant_id, raw_material_id: 10, qty_per_pcs: 2, no_need: false,
        nama: 'Kain Uji', tipe: 'kain', jenis: 'roll', satuan: 'yard', warna: 'Black', warna_kode: 'BLK', size: i ? 'L' : 'M',
      })),
      {
        id: 3, variant_id: 903, raw_material_id: 10, qty_per_pcs: 2, no_need: false,
        nama: 'Kain Uji', tipe: 'kain', jenis: 'roll', satuan: 'yard', warna: 'White', warna_kode: 'WHT', size: 'M',
      },
      ...[901, 902, 903].map((variant_id, i) => ({
        id: 10 + i, variant_id, raw_material_id: 11, qty_per_pcs: 0.1, no_need: false,
        nama: 'Benang Uji', tipe: 'aksesoris', jenis: 'benang jahit', satuan: 'pcs',
        warna: i === 2 ? 'White' : 'Black', warna_kode: i === 2 ? 'WHT' : 'BLK', size: i === 1 ? 'L' : 'M',
      })),
      ...[901, 902, 903].map((variant_id, i) => ({
        id: 20 + i, variant_id, raw_material_id: 12, qty_per_pcs: 1, no_need: false,
        nama: 'Label Uji', tipe: 'aksesoris', jenis: 'label', satuan: 'pcs',
        warna: i === 2 ? 'White' : 'Black', warna_kode: i === 2 ? 'WHT' : 'BLK', size: i === 1 ? 'L' : 'M',
      })),
    ],
  },
  {
    id: 100, nama: 'Produk Tanpa Varian', kategori: 'Top', tipe_produksi: 'beli_jadi',
    design_code: 'LVU-TOP-100', brand: 'LIVOU', harga: 0,
    created_at: '2026-12-17T02:00:00.000Z', foto_path: null, varian: [], marketplaces: [], bom: [],
  },
];

const productionCard = kartu(
  'p-baru', 'Produk Baru', 'CSC-TOP-99',
  [
    { nama: 'Black', kode: 'BLK', pcs: [{ ukuran: 'M', qty: 10 }, { ukuran: 'L', qty: 20 }] },
    { nama: 'White', kode: 'WHT', pcs: [{ ukuran: 'M', qty: 30 }] },
  ],
  { jumlahUploadPos: 0, dateInvoiceProduct: '2026-12-18', flowTransaction: 'livou_transfer' },
  5000,
);
const productionCard2 = kartu(
  'p-baru-2', 'Produk Baru', 'CSC-TOP-99',
  [{ nama: 'Black', kode: 'BLK', pcs: [{ ukuran: 'M', qty: 10 }] }],
  {},
  5000,
);
productionCard2.dateRequest = '2026-12-18';
productionCard2.workcode = 'PDFF_CSC-TOP-99_B-02';
productionCard2.batch = 'B-02';

const wlCard = kartu(
  'w-baru', 'Produk Impor Baru', 'CSC-IMP-01',
  [{ nama: 'Cream', kode: 'CRM', pcs: [{ ukuran: 'M', qty: 40, kode: 'CSC-IMP-01-CRM-M' }] }],
  {
    kodeShipmentLivou: 'SH-TEST-001',
    dateInvoiceLogistic: '2026-12-18',
    totalPaymentLogistic: 80000,
    totalPaymentProduct: 4000000,
    dateInvoiceProduct: '2026-12-18',
  },
);
wlCard.kategoriVendor = 'Thailand';
wlCard.namaVendor = 'Supplier Impor';
const wlMissing = kartu(
  'w-kosong', 'Produk Belum Bayar', 'CSC-IMP-02',
  [{ nama: 'Black', kode: 'BLK', pcs: [{ ukuran: 'M', qty: 10 }] }],
  { kodeShipmentLivou: 'SH-TEST-002' },
);
const wlZero = kartu(
  'w-nol', 'Produk Nol', 'CSC-IMP-03',
  [{ nama: 'Black', kode: 'BLK', pcs: [{ ukuran: 'M', qty: 10 }] }],
  { totalPaymentLogistic: 0, totalPaymentProduct: 0 },
);

const master = {
  materials: [
    {
      id: 10, kode_bahan: 'KB-10', nama: 'Kain Uji', tipe: 'kain', jenis: 'roll', satuan: 'yard',
      stok: 150, lokasi: 'Gudang', foto_path: 'kain.jpg', harga_terakhir: 200,
      created_at: '2026-12-01T00:00:00.000Z', updated_at: '2026-12-02T00:00:00.000Z',
      variants: [
        { id: 101, nama_varian: 'Black', stok: 80, satuan: 'yard' },
        { id: 102, nama_varian: 'White', stok: 70, satuan: 'yard' },
      ],
    },
    {
      id: 11, kode_bahan: 'KB-11', nama: 'Benang Uji', tipe: 'aksesoris', jenis: 'benang jahit', satuan: 'pcs',
      stok: 100, lokasi: 'Gudang', foto_path: null, harga_terakhir: 50,
      created_at: '2026-12-01T00:00:00.000Z', updated_at: '2026-12-01T00:00:00.000Z', variants: [],
    },
    {
      id: 12, kode_bahan: 'KB-12', nama: 'Label Uji', tipe: 'aksesoris', jenis: 'label', satuan: 'pcs',
      stok: 100, lokasi: 'Gudang', foto_path: null, harga_terakhir: 10,
      created_at: '2026-12-01T00:00:00.000Z', updated_at: '2026-12-01T00:00:00.000Z', variants: [],
    },
  ],
  transactions: [
    {
      id: 501, purchase_order_id: 51, raw_material_id: 10, raw_material_variant_id: 101,
      tanggal: '2026-12-10', kategori: 'kain', workcode: 'KB-10', jenis: 'roll', nama: 'Kain Uji',
      foto_path: 'kain.jpg', variasi: 'Black', qty: 50, unit: 'yard', harga_per_unit: 100,
      supplier: 'Supplier Kain', pic: 'fany', flow_transaction: 'Livou Transfer', lokasi: 'Gudang',
      proof_of_invoice_path: 'nota-po.jpg', status: 'validated', finance_validation: '2026-12-11T00:00:00.000Z',
    },
  ],
  batches: [
    { id: 1, raw_material_id: 10, qty_sisa: 50, harga_satuan: 100, tgl_masuk: '2026-12-01' },
    { id: 2, raw_material_id: 10, qty_sisa: 100, harga_satuan: 200, tgl_masuk: '2026-12-10' },
    { id: 3, raw_material_id: 11, qty_sisa: 100, harga_satuan: 50, tgl_masuk: '2026-12-01' },
    { id: 4, raw_material_id: 12, qty_sisa: 100, harga_satuan: 10, tgl_masuk: '2026-12-01' },
  ],
  shipments: [
    {
      id: 71, kode_shipment: 'SH-TEST-001', tgl_kirim: '2026-12-15', freight_forwarder: 'Logistik Uji',
      no_invoice_logistic: 'INV-LOG-1', harga_per_kg: 20000, total_kg: 4, total_pcs: 40,
      invoices: [{
        id: 711, nama_supplier: 'Supplier Impor', no_invoice_supplier: 'INV-SUP-1', sku_supplier: 'SUP-1',
        qty: 40, harga_per_pcs: 250, mata_uang: 'THB', kurs: 400, subtotal_idr: 4000000,
        nama_product: 'Produk Impor Baru', design_code: 'CSC-IMP-01', gram_per_pcs: 100,
      }],
    },
    {
      id: 72, kode_shipment: 'SH-LEGACY-001', tgl_kirim: '2026-12-01', freight_forwarder: 'Logistik Lama',
      no_invoice_logistic: 'INV-LOG-2', harga_per_kg: 10000, total_kg: 2, total_pcs: 10,
      invoices: [{
        id: 721, nama_supplier: 'Supplier Lama', no_invoice_supplier: 'INV-SUP-2', sku_supplier: 'SUP-2',
        qty: 10, harga_per_pcs: 100, mata_uang: 'THB', kurs: 400, subtotal_idr: 400000,
        nama_product: 'Produk Lama', design_code: 'CSC-OLD-01', gram_per_pcs: 200,
      }],
    },
  ],
};

export const hasilBatas = petakanMasterData({
  register: [{
    id: 200, nama: 'Produk Sama', kategori: 'Top', tipe_produksi: 'sendiri',
    design_code: 'LVU-TOP-200', brand: 'LIVOU', harga: 0,
    created_at: '2026-12-17T00:00:00.000Z', foto_path: 'salah.jpg', varian: [], marketplaces: [], bom: [],
  }],
  production: [{
    kartu: kartu('p-tanpa-bom', 'Produk Sama', 'CSC-TOP-999',
      [{ nama: 'Black', kode: 'BLK', pcs: [{ ukuran: 'M', qty: 10 }] }], {}, 5000),
    simpanan: simpanan(),
  }],
  whitelabel: [],
  master: {
    materials: [], transactions: [], batches: [],
    shipments: [{
      id: 99, kode_shipment: 'SH-NOL', tgl_kirim: '2026-12-01', freight_forwarder: '',
      no_invoice_logistic: '', harga_per_kg: 0, total_kg: 0, total_pcs: 0,
      invoices: [{
        id: 991, nama_supplier: 'Supplier', no_invoice_supplier: '', sku_supplier: '',
        qty: 10, harga_per_pcs: 100, mata_uang: 'THB', kurs: 400, subtotal_idr: 400000,
        nama_product: 'Produk Lama', design_code: 'CSC-OLD-99', gram_per_pcs: 0,
      }],
    }],
  },
});

export const hasil = petakanMasterData({
  register,
  production: [
    {
      kartu: productionCard,
      simpanan: simpanan(
        { 'BLK|M': 10, 'BLK|L': 20, 'WHT|M': 30 },
        [
          {
            urut: 1, tanggal: '2026-12-20', lokasi: 'gudang', sumber: 'stok',
            datang: { 'BLK|M': 10, 'BLK|L': 20 }, dicatatOleh: 'Fany', status: 'final',
          },
          {
            urut: 2, tanggal: '2026-12-21', lokasi: 'gudang', sumber: 'stok',
            datang: { 'WHT|M': 30 }, dicatatOleh: 'Fany', status: 'draft',
          },
        ],
      ),
    },
    { kartu: productionCard2, simpanan: simpanan() },
  ],
  whitelabel: [
    {
      kartu: wlCard,
      simpanan: simpanan({}, [{
        urut: 1, tanggal: '2026-12-22', lokasi: 'gudang', sumber: 'stok',
        datang: { 'CRM|M': 38 }, suratJalanQty: 40, dicatatOleh: 'Fany', status: 'final',
      }]),
    },
    { kartu: wlMissing, simpanan: simpanan() },
    { kartu: wlZero, simpanan: simpanan() },
  ],
  master,
});
`;

if (entri.includes('`')) {
  console.error('GAGAL: fixture bundel tidak boleh memuat backtick.');
  process.exit(1);
}

try {
  writeFileSync(
    konfig,
    `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': path.resolve(${JSON.stringify(frontendDir)}, 'src') }, dedupe: ['react', 'react-dom'] },
  build: { ssr: ${JSON.stringify(masuk)}, outDir: ${JSON.stringify(kerja)}, emptyOutDir: true, minify: false, rollupOptions: { output: { format: 'esm', entryFileNames: 'master.mjs' } } },
});
`,
    'utf8'
  );
  writeFileSync(masuk, entri, 'utf8');
  execFileSync('npx', ['vite', 'build', '--config', konfig], {
    cwd: frontendDir,
    stdio: 'pipe',
    encoding: 'utf8',
  });
} catch (e) {
  console.error('GAGAL membangun bundel mapper Master Data');
  console.error(String(e.stdout ?? '') + String(e.stderr ?? e.message ?? e));
  process.exit(1);
}

const { hasil, hasilBatas } = await import(pathToFileURL(path.join(kerja, 'master.mjs')).href);

// Material: transaksi PO + master yang belum punya transaksi.
const transaksi = hasil.material.find((r) => r.id === 'po-item-501');
const masterWhite = hasil.material.find((r) => r.nama === 'Kain Uji' && r.variasi === 'White');
cek('Material memuat transaksi PO database', !!transaksi, JSON.stringify(hasil.material));
cek('Material transaksi membawa supplier/PIC/flow/bukti nota/finance', transaksi?.supplier === 'Supplier Kain' && transaksi?.pic === 'fany' && transaksi?.flowTransaction === 'livou_transfer' && transaksi?.proofOfInvoice === '/uploads/nota-po.jpg' && transaksi?.financeValidation === '2026-12-11');
cek('Mutasi SS Material tetap kosong karena belum tersimpan', transaksi?.mutasiSs === null);
cek('Varian master tanpa transaksi tetap otomatis tampil', masterWhite?.qty === 70 && masterWhite?.supplier === '');
cek('Varian yang sudah punya transaksi tidak diduplikasi sebagai master', hasil.material.filter((r) => r.nama === 'Kain Uji' && r.variasi === 'Black').length === 1);

// Product: Register adalah sumber utama, kartu Progress menambah yang belum ada.
cek('Produk Register baru tampil per varian', hasil.product.filter((r) => r.nama === 'Produk Baru').length === 3);
cek('Produk Register tanpa varian tetap tampil', hasil.product.some((r) => r.nama === 'Produk Tanpa Varian' && r.sourceProduction === 'white_label' && r.warna === ''));
cek('Varian kartu White Label yang belum di Register tampil', hasil.product.some((r) => r.kode === 'CSC-IMP-01-CRM-M' && r.sourceProduction === 'white_label'));
cek('Kartu Production tidak menduplikasi varian Register yang sama', hasil.product.filter((r) => r.nama === 'Produk Baru' && r.warna === 'Black' && r.size === 'M').length === 1);

// White Label + HPP.
const wl = hasil.whitelabel.find((r) => r.workcodePdff.includes('CSC-IMP-01'));
cek('Kartu White Label baru tampil dan diperkaya shipment berkode sama', wl?.codeShipment === 'SH-TEST-001' && wl?.logisticName === 'Logistik Uji' && wl?.currency === 'THB');
cek('City-Country dan bukti White Label tidak ditebak', wl?.cityCountry === '' && wl?.invoiceLogistic === null && wl?.proofPaymentLogistic === null);
cek('Shipment lama tanpa kartu tetap tampil', hasil.whitelabel.some((r) => r.codeShipment === 'SH-LEGACY-001' && r.workcodePdff === ''));
const hppWl = hasil.hpp.find((r) => r.namaProduct === 'Produk Impor Baru');
cek('HPP White Label dari total kartu', dekat(hppWl?.hpp, 102000), JSON.stringify(hppWl));
cek('HPP White Label membawa kurs/supplier/gram shipment', hppWl?.kurs === 400 && hppWl?.skuSupplier === 'SUP-1' && hppWl?.gramPerPcs === 100);
cek('Bukti HPP tetap kosong', hppWl?.proofNotaProduct === null && hppWl?.proofPaymentLogistic === null);
cek('Total pembayaran belum diisi menghasilkan HPP kosong, bukan nol', hasil.hpp.find((r) => r.namaProduct === 'Produk Belum Bayar')?.hpp === null);
cek('Total pembayaran nol yang memang diisi menghasilkan HPP nol', hasil.hpp.find((r) => r.namaProduct === 'Produk Nol')?.hpp === 0);

// Production Fulfillment table.
const pdff = hasil.productionFulfillment.find((r) => r.id === 'p-baru');
cek('Kartu Production baru tampil di tabel PDFF', !!pdff);
cek('PDFF memakai cutting dan kedatangan final saja', pdff?.cuttingTotalPcs === 60 && pdff?.jumlahDatang === 1 && pdff?.totalRealPcs === 30);
cek('PDFF membedakan Jumlah Upload POS nol dari belum diisi', pdff?.jumlahUploadPos === 0 && hasil.productionFulfillment.find((r) => r.id === 'w-kosong')?.jumlahUploadPos === null);
cek('Semua bukti PDFF kosong dan tanggal finance tidak ditebak', pdff?.proofRegisterPlanPdff === null && pdff?.suratJalan === null && pdff?.financeValidateProducts === '' && pdff?.financeValidateLogistics === '');
cek('HPP Production PDFF dari FIFO + CMT, benang tidak dihitung', dekat(pdff?.hpp, (19000 + 600 + 300000) / 60), JSON.stringify(pdff));
cek('Harga jual PDFF mengikuti margin 2,4', dekat(pdff?.sellingPrice, ((19000 + 600 + 300000) / 60) * 2.4));

// Barang Datang.
cek('Barang Datang hanya kedatangan final', hasil.barangDatang.filter((r) => r.workcodePdff === pdff?.workcodePdff).length === 2);
const datangWl = hasil.barangDatang.find((r) => r.namaProduct === 'Produk Impor Baru');
cek('Barang Datang White Label membandingkan surat jalan', datangWl?.suratJalanQty === 40 && datangWl?.realTerimaQty === 38 && datangWl?.kondisiTerakhir === 'Tidak Sesuai');
cek('Bukti Barang Datang tetap kosong', datangWl?.buktiTerima === null && datangWl?.suratJalan === null && datangWl?.uploadPos === null);

// BOM + FIFO.
const kain = hasil.bomHpp.find((r) => r.workcodePdff === pdff?.workcodePdff && r.namaMaterial === 'Kain Uji');
cek('BOM per warna tidak menggandakan usage', kain?.totalUsage === 120, JSON.stringify(kain));
cek('FIFO kain memakai lapisan tertua lebih dulu', dekat(kain?.fifoPricePerUnit, 19000 / 120) && dekat(kain?.totalCost, 19000));
const benang = hasil.bomHpp.find((r) => r.workcodePdff === pdff?.workcodePdff && r.namaMaterial === 'Benang Uji');
cek('Benang tampil di BOM tetapi tidak masuk Total Cost HPP', benang?.totalCost === null && dekat(benang?.fifoPricePerUnit, 50));
const cmt = hasil.bomHpp.find((r) => r.workcodePdff === pdff?.workcodePdff && r.kategori === 'cmt_cost');
cek('CMT kartu menjadi baris BOM + HPP', cmt?.fifoPricePerUnit === 5000 && cmt?.totalUsage === 60 && cmt?.totalCost === 300000);
const kainKartu2 = hasil.bomHpp.find((r) => r.workcodePdff.includes('B-02') && r.namaMaterial === 'Kain Uji');
cek('Lapisan FIFO tidak dipakai ulang untuk kartu berikutnya', kainKartu2?.fifoPricePerUnit === 200 && kainKartu2?.totalCost === 4000, JSON.stringify(kainKartu2));

cek('Produk Register tanpa keputusan BOM tidak menghasilkan HPP CMT saja',
  hasilBatas.productionFulfillment[0]?.hpp === null, JSON.stringify(hasilBatas.productionFulfillment));
cek('Foto Register tidak dipinjam bila design code berbeda walau nama sama',
  hasilBatas.productionFulfillment[0]?.fotoProduct === null);
cek('Nol bawaan shipment lama dibaca belum diisi, bukan logistik gratis',
  hasilBatas.hpp[0]?.pricePerKg === null && hasilBatas.hpp[0]?.gramPerPcs === null && hasilBatas.hpp[0]?.hpp === null,
  JSON.stringify(hasilBatas.hpp));

// Tujuh halaman tidak boleh lagi membawa banner/data contoh.
for (const file of [
  'Material.tsx',
  'Product.tsx',
  'Whitelabel.tsx',
  'ProductionFulfillment.tsx',
  'HppPratinjau.tsx',
  'BarangDatang.tsx',
  'BomHpp.tsx',
]) {
  const isi = readFileSync(path.join(frontendDir, 'src/pages', file), 'utf8');
  cek(`${file} tanpa BannerPratinjau/barisContoh`, !isi.includes('BannerPratinjau') && !isi.includes('barisContoh'));
}

if (gagal.length) {
  console.error(`\n${gagal.length} check gagal.`);
  process.exit(1);
}
console.log('\nSemua check Master Data lulus.');
