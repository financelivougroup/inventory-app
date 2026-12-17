// ===== Master Data: sumber database -> baris tujuh tabel =====
//
// Halaman Master Data tidak lagi memiliki baris contoh. File ini adalah satu
// seam pemetaan yang dipakai semuanya:
//
//   Register Produk  -> Product + resep BOM
//   Progress         -> Product, White Label, Production Fulfillment,
//                       HPP White Label, Barang Datang, BOM + HPP Production
//   /api/master-data -> material master, transaksi PO database, lapisan FIFO,
//                       shipment/invoice lama
//
// Aturan kejujuran yang dijaga di sini:
//   - nilai yang belum tersimpan tetap kosong/null, tidak diganti contoh;
//   - bukti berkas Progress dan checklist Kunci belum persisten, jadi kolom
//     bukti terkait selalu null;
//   - harga FIFO hanya dari material_batches yang masih tersisa;
//   - pencocokan antar-sumber harus persis dan tidak ambigu. Kalau ambigu,
//     field pinjaman dikosongkan daripada mengambil milik record lain.

import { urlUnggahan } from './api';
import type { ProdukApi } from './registerProduk';
import type { SimpananKartu } from './fulfillmentApi';
import {
  MARGIN_HARGA_JUAL,
  barisVarian,
  skuVarian,
  totalPcs,
  type KartuPdff,
  type Kedatangan,
} from '@/pages/production-fulfillment/data-kanban';

// ===== Bentuk respons /api/master-data =====

export interface MaterialMasterApi {
  id: number;
  kode_bahan: string | null;
  nama: string;
  tipe: string;
  jenis: string | null;
  satuan: string;
  stok: number | string;
  lokasi: string | null;
  foto_path: string | null;
  harga_terakhir: number | string | null;
  created_at: string | null;
  updated_at: string | null;
  variants: { id: number; nama_varian: string; stok: number | string; satuan: string }[];
}

export interface TransaksiMaterialApi {
  id: number;
  purchase_order_id: number;
  raw_material_id: number;
  raw_material_variant_id: number | null;
  tanggal: string | null;
  kategori: string;
  workcode: string | null;
  jenis: string | null;
  nama: string;
  foto_path: string | null;
  variasi: string | null;
  qty: number | string;
  unit: string;
  harga_per_unit: number | string;
  supplier: string | null;
  pic: string | null;
  flow_transaction: string | null;
  lokasi: string | null;
  proof_of_invoice_path: string | null;
  status: string;
  finance_validation: string | null;
}

export interface BatchMaterialApi {
  id: number;
  raw_material_id: number;
  qty_sisa: number | string;
  harga_satuan: number | string;
  tgl_masuk: string | null;
}

export interface InvoiceShipmentApi {
  id: number;
  nama_supplier: string | null;
  no_invoice_supplier: string | null;
  sku_supplier: string | null;
  qty: number | string;
  harga_per_pcs: number | string;
  mata_uang: string | null;
  kurs: number | string | null;
  subtotal_idr: number | string | null;
  nama_product: string | null;
  design_code: string | null;
  gram_per_pcs: number | string | null;
}

export interface ShipmentApi {
  id: number;
  kode_shipment: string;
  tgl_kirim: string | null;
  freight_forwarder: string | null;
  no_invoice_logistic: string | null;
  harga_per_kg: number | string | null;
  total_kg: number | string | null;
  total_pcs: number | string | null;
  invoices: InvoiceShipmentApi[];
}

export interface SumberMasterApi {
  materials: MaterialMasterApi[];
  transactions: TransaksiMaterialApi[];
  batches: BatchMaterialApi[];
  shipments: ShipmentApi[];
}

export interface KartuMasterData {
  kartu: KartuPdff;
  simpanan: SimpananKartu;
}

export interface SumberMasterData {
  register: ProdukApi[];
  production: KartuMasterData[];
  whitelabel: KartuMasterData[];
  master: SumberMasterApi;
}

// ===== Bentuk baris tabel =====

export interface BarisMaterial {
  id: string;
  tanggal: string;
  kategori: string;
  workcode: string;
  jenis: string;
  nama: string;
  foto: string | null;
  variasi: string;
  hargaPerUnit: number | null;
  qty: number;
  unit: string;
  supplier: string;
  pic: string;
  flowTransaction: string;
  lokasi: string;
  proofOfInvoice: string | null;
  mutasiSs: string | null;
  financeValidation: string;
}

export interface BarisProduct {
  id: string;
  sourceProduction: string;
  kode: string;
  nama: string;
  foto: string | null;
  brand: string;
  registerDate: string;
  warna: string;
  size: string;
}

export interface BarisWhitelabel {
  id: string;
  codeShipment: string;
  cityCountry: string;
  currency: string;
  logisticName: string;
  noInvoiceLogistic: string;
  dateInvoiceLogistic: string;
  invoiceLogistic: string | null;
  proofPaymentLogistic: string | null;
  workcodePdff: string;
}

export interface BarisPdff {
  id: string;
  workcodePdff: string;
  productName: string;
  fotoProduct: string | null;
  batch: string;
  dateRequest: string;
  brand: string;
  sourceProduction: string;
  kategoriVendor: string;
  namaVendor: string;
  skuDesign: string;
  pic: string;
  proofRegisterPlanPdff: string | null;
  suratJalan: string | null;
  buktiCuttingVendor: string | null;
  cuttingTotalPcs: number | null;
  registerCuttingPdff: string | null;
  kodeShipmentLivou: string;
  dateInvoiceLogistic: string;
  invoiceLogistic: string | null;
  proofPaymentLogistic: string | null;
  tanggalTerima: string;
  jumlahDatang: number;
  totalRealPcs: number;
  kesesuaianRealStock: string;
  solution: string;
  logSolution: string;
  dateInvoiceProduct: string;
  invoiceProduct: string | null;
  flowTransaction: string;
  proofPaymentProduct: string | null;
  proofReimburse: string | null;
  proofKalkulasiHpp: string | null;
  proofKalkulasiSellingPrice: string | null;
  proofUploadEcommerce: string | null;
  jumlahUploadPos: number | null;
  uploadPos: string | null;
  financeValidateProducts: string;
  financeValidateLogistics: string;
  hpp: number | null;
  sellingPrice: number | null;
}

export interface BarisHpp {
  id: string;
  codeShipment: string;
  currency: string;
  pricePerKg: number | null;
  totalKg: number | null;
  totalPaymentLogistic: number | null;
  actualIdrPaidLogistic: number | null;
  proofNotaLogistic: string | null;
  proofPaymentLogistic: string | null;
  namaSupplier: string;
  totalPcs: number | null;
  totalPrice: number | null;
  actualIdrPaidProduct: number | null;
  skuSupplier: string;
  proofNotaProduct: string | null;
  proofPaymentProduct: string | null;
  workcodePdff: string;
  namaProduct: string;
  pcs: number | null;
  pricePerPcs: number | null;
  kurs: number | null;
  gramPerPcs: number | null;
  hpp: number | null;
}

export interface BarisBarangDatang {
  id: string;
  workcodePdff: string;
  namaProduct: string;
  warnaProduct: string;
  sizeProduct: string;
  brand: string;
  sourceProduction: string;
  kategoriVendor: string;
  supplier: string;
  tanggalTerima: string;
  buktiTerima: string | null;
  suratJalan: string | null;
  suratJalanQty: number | null;
  realTerimaQty: number;
  kondisiTerakhir: string;
  registerStockToPdff: string | null;
  uploadPos: string | null;
}

export interface BarisBom {
  id: string;
  workcodePdff: string;
  namaProduct: string;
  kategori: string;
  kodeMaterial: string;
  jenisMaterial: string;
  namaMaterial: string;
  variasiMaterial: string;
  qtyPerUnit: number;
  unit: string;
  scope: string;
  appliesTo: string;
  jumlahVarian: number;
  jumlahPcs: number;
  fifoPricePerUnit: number | null;
  totalUsage: number;
  totalCost: number | null;
}

export interface HasilMasterData {
  material: BarisMaterial[];
  product: BarisProduct[];
  whitelabel: BarisWhitelabel[];
  productionFulfillment: BarisPdff[];
  hpp: BarisHpp[];
  barangDatang: BarisBarangDatang[];
  bomHpp: BarisBom[];
}

// ===== Helper kecil =====

const teks = (nilai: unknown): string => (typeof nilai === 'string' ? nilai.trim() : '');
const tanggal = (nilai: unknown): string => teks(nilai).slice(0, 10);
const angka = (nilai: unknown): number | null => {
  if (nilai === null || nilai === undefined || nilai === '') return null;
  const n = Number(nilai);
  return Number.isFinite(n) ? n : null;
};
const angkaAtauNol = (nilai: unknown): number => angka(nilai) ?? 0;
const angkaPositif = (nilai: unknown): number | null => {
  const n = angka(nilai);
  return n !== null && n > 0 ? n : null;
};
const normal = (nilai: unknown): string =>
  teks(nilai).toLowerCase().replace(/\s+/g, ' ');
const unikTeks = (nilai: (string | null | undefined)[]): string[] => [
  ...new Set(nilai.map(teks).filter(Boolean)),
];
const gabungUnik = (nilai: (string | null | undefined)[]): string => unikTeks(nilai).join(', ');

function normalDesign(nilai: unknown): string {
  return teks(nilai)
    .toUpperCase()
    .replace(/^PDFF[_-]/, '')
    .replace(/^(LVU|CSC|JCR)-/, '');
}

function kategoriMaterial(tipe: unknown): string {
  const nilai = normal(tipe);
  if (nilai === 'kain' || nilai === 'fabric') return 'fabric';
  if (nilai === 'aksesoris' || nilai === 'accessories') return 'accessories';
  if (nilai === 'cmt_cost') return 'cmt_cost';
  return teks(tipe);
}

function flowSlug(nilai: unknown): string {
  const nilaiNormal = normal(nilai).replace(/[\s-]+/g, '_');
  if (nilaiNormal === 'livou_transfer' || nilaiNormal === 'reimbursement') return nilaiNormal;
  return teks(nilai);
}

function kategoriVendorSlug(sumber: 'production' | 'white_label', nilai: unknown): string {
  const nilaiNormal = normal(nilai);
  const peta: Record<string, string> =
    sumber === 'production'
      ? { inhouse: 'inhouse', konveksi: 'konveksi', garment: 'garment' }
      : { china: 'china', thailand: 'thailand', indonesia: 'indonesia' };
  return peta[nilaiNormal] ?? teks(nilai);
}

function fotoUrl(path: string | null | undefined): string | null {
  const url = urlUnggahan(path);
  return url || null;
}

function produkRegisterUntukKartu(
  register: ProdukApi[],
  kartu: KartuPdff,
): ProdukApi | undefined {
  const designKartu = teks(kartu.detail.designCode).toUpperCase();
  const persis = register.filter(
    (p) => teks(p.design_code).toUpperCase() === designKartu && designKartu !== '',
  );
  if (persis.length === 1) return persis[0];
  if (persis.length > 1) return undefined;

  const designNormal = normalDesign(kartu.detail.designCode);
  const cocokDesign = register.filter(
    (p) => designNormal !== '' && normalDesign(p.design_code) === designNormal,
  );
  if (cocokDesign.length === 1) return cocokDesign[0];
  if (cocokDesign.length > 1) return undefined;

  // Nama sama tidak cukup bila kedua design code terisi tetapi berbeda:
  // itu produk lain yang kebetulan bernama sama, bukan sumber foto/resep.
  const registerTanpaDesign = register.filter((p) => normalDesign(p.design_code) === '');
  const cocokNama = registerTanpaDesign.filter(
    (p) => normal(p.nama) === normal(kartu.productName),
  );
  return cocokNama.length === 1 ? cocokNama[0] : undefined;
}

// ===== Material =====

function petakanMaterial(master: SumberMasterApi): BarisMaterial[] {
  const transaksi: BarisMaterial[] = master.transactions.map((t) => ({
    id: `po-item-${t.id}`,
    tanggal: tanggal(t.tanggal),
    kategori: kategoriMaterial(t.kategori),
    workcode: teks(t.workcode),
    jenis: teks(t.jenis),
    nama: teks(t.nama),
    foto: fotoUrl(t.foto_path),
    variasi: teks(t.variasi),
    hargaPerUnit: angka(t.harga_per_unit),
    qty: angkaAtauNol(t.qty),
    unit: teks(t.unit),
    supplier: teks(t.supplier),
    pic: teks(t.pic),
    flowTransaction: flowSlug(t.flow_transaction),
    lokasi: teks(t.lokasi),
    proofOfInvoice: fotoUrl(t.proof_of_invoice_path),
    // Belum ada field persisten untuk screenshot mutasi PO.
    mutasiSs: null,
    financeValidation:
      t.status === 'validated' || t.status === 'received' ? tanggal(t.finance_validation) : '',
  }));

  const terCover = new Set(
    master.transactions.map((t) => `${t.raw_material_id}|${t.raw_material_variant_id ?? ''}`),
  );
  const masterRows: BarisMaterial[] = [];

  for (const material of master.materials) {
    const varian = material.variants.length > 0 ? material.variants : [null];
    for (const variant of varian) {
      const kunci = `${material.id}|${variant?.id ?? ''}`;
      const kunciTanpaVarian = `${material.id}|`;
      if (terCover.has(kunci) || (!variant && terCover.has(kunciTanpaVarian))) continue;
      // Transaksi tanpa varian menutupi baris master tanpa varian, tetapi
      // varian master yang spesifik tetap ditampilkan agar stoknya terlihat.
      masterRows.push({
        id: `material-${material.id}-${variant?.id ?? 'master'}`,
        tanggal: tanggal(material.created_at),
        kategori: kategoriMaterial(material.tipe),
        workcode: teks(material.kode_bahan),
        jenis: teks(material.jenis),
        nama: teks(material.nama),
        foto: fotoUrl(material.foto_path),
        variasi: teks(variant?.nama_varian),
        hargaPerUnit: angka(material.harga_terakhir),
        qty: angkaAtauNol(variant?.stok ?? material.stok),
        unit: teks(variant?.satuan ?? material.satuan),
        supplier: '',
        pic: '',
        flowTransaction: '',
        lokasi: teks(material.lokasi),
        proofOfInvoice: null,
        mutasiSs: null,
        financeValidation: '',
      });
    }
  }

  return [...transaksi, ...masterRows].sort(
    (a, b) => b.tanggal.localeCompare(a.tanggal) || a.nama.localeCompare(b.nama, 'id') || a.id.localeCompare(b.id),
  );
}

// ===== Product =====

function petakanProduct(sumber: SumberMasterData): BarisProduct[] {
  const rows: BarisProduct[] = [];
  const kunci = new Set<string>();

  const tambah = (row: BarisProduct, kunciTambahan: string) => {
    const kunciUtama = `${row.sourceProduction}|${normal(row.kode)}`;
    if (kunci.has(kunciUtama) || kunci.has(kunciTambahan)) return;
    kunci.add(kunciUtama);
    kunci.add(kunciTambahan);
    rows.push(row);
  };

  for (const produk of sumber.register) {
    const sourceProduction = produk.tipe_produksi === 'beli_jadi' ? 'white_label' : 'production';
    const foto = fotoUrl(produk.foto_path);
    if (produk.varian.length === 0) {
      tambah(
        {
          id: `register-${produk.id}`,
          sourceProduction,
          kode: teks(produk.design_code),
          nama: teks(produk.nama),
          foto,
          brand: teks(produk.brand),
          registerDate: tanggal(produk.created_at),
          warna: '',
          size: '',
        },
        `${sourceProduction}|design:${normalDesign(produk.design_code)}|nama:${normal(produk.nama)}`,
      );
      continue;
    }
    for (const varian of produk.varian) {
      tambah(
        {
          id: `register-variant-${varian.id}`,
          sourceProduction,
          kode: teks(varian.sku),
          nama: teks(produk.nama),
          foto,
          brand: teks(produk.brand),
          registerDate: tanggal(produk.created_at),
          warna: teks(varian.warna),
          size: teks(varian.size),
        },
        `${sourceProduction}|design:${normalDesign(produk.design_code)}|${normal(varian.warna)}|${normal(varian.size)}`,
      );
    }
  }

  const tambahKartu = (items: KartuMasterData[], sourceProduction: 'production' | 'white_label') => {
    for (const { kartu } of items) {
      const register = produkRegisterUntukKartu(sumber.register, kartu);
      for (const warna of kartu.detail.warna) {
        for (const ukuran of warna.pcs) {
          const kode = teks(ukuran.kode) || skuVarian(kartu, warna.kode, ukuran.ukuran);
          tambah(
            {
              id: `card-${sourceProduction}-${kartu.id}-${warna.kode}-${ukuran.ukuran}`,
              sourceProduction,
              kode,
              nama: kartu.productName,
              foto: register ? fotoUrl(register.foto_path) : null,
              brand: kartu.brand,
              registerDate: kartu.dateRequest,
              warna: warna.nama,
              size: ukuran.ukuran,
            },
            `${sourceProduction}|design:${normalDesign(kartu.detail.designCode)}|${normal(warna.nama)}|${normal(ukuran.ukuran)}`,
          );
        }
      }
    }
  };

  tambahKartu(sumber.production, 'production');
  tambahKartu(sumber.whitelabel, 'white_label');

  return rows.sort(
    (a, b) =>
      a.nama.localeCompare(b.nama, 'id') ||
      a.sourceProduction.localeCompare(b.sourceProduction) ||
      a.warna.localeCompare(b.warna, 'id') ||
      a.size.localeCompare(b.size, 'id'),
  );
}

// ===== Shipment / White Label / HPP White Label =====

interface KonteksShipment {
  shipmentUntukKartu: Map<string, ShipmentApi>;
  shipmentTanpaKartu: ShipmentApi[];
}

function konteksShipment(sumber: SumberMasterData): KonteksShipment {
  const shipmentPerKode = new Map<string, ShipmentApi[]>();
  for (const shipment of sumber.master.shipments) {
    const kode = teks(shipment.kode_shipment);
    if (!kode) continue;
    shipmentPerKode.set(kode, [...(shipmentPerKode.get(kode) ?? []), shipment]);
  }

  const kartuPerKode = new Map<string, KartuMasterData[]>();
  for (const item of sumber.whitelabel) {
    const kode = teks(item.kartu.tahapAkhir?.kodeShipmentLivou);
    if (!kode) continue;
    kartuPerKode.set(kode, [...(kartuPerKode.get(kode) ?? []), item]);
  }

  const shipmentUntukKartu = new Map<string, ShipmentApi>();
  const kodeTerpakai = new Set<string>();
  for (const [kode, kartu] of kartuPerKode) {
    const shipments = shipmentPerKode.get(kode) ?? [];
    if (shipments.length > 0) kodeTerpakai.add(kode);
    // Pengayaan hanya bila satu kartu dan satu shipment. Kode yang dipakai
    // bersama tidak boleh membuat dua kartu meminjam invoice yang sama.
    if (kartu.length === 1 && shipments.length === 1) {
      shipmentUntukKartu.set(kartu[0].kartu.id, shipments[0]);
    }
  }

  return {
    shipmentUntukKartu,
    shipmentTanpaKartu: sumber.master.shipments.filter(
      (s) => !kodeTerpakai.has(teks(s.kode_shipment)),
    ),
  };
}

function mataUangShipment(shipment?: ShipmentApi): string {
  if (!shipment) return '';
  return gabungUnik(shipment.invoices.map((i) => i.mata_uang));
}

function petakanWhitelabel(
  sumber: SumberMasterData,
  konteks: KonteksShipment,
): BarisWhitelabel[] {
  const rows: BarisWhitelabel[] = sumber.whitelabel.map(({ kartu }) => {
    const shipment = konteks.shipmentUntukKartu.get(kartu.id);
    return {
      id: `wl-card-${kartu.id}`,
      codeShipment: teks(kartu.tahapAkhir?.kodeShipmentLivou),
      // Kota-negara belum tersimpan di kartu maupun tabel shipment.
      cityCountry: '',
      currency: mataUangShipment(shipment),
      logisticName: teks(shipment?.freight_forwarder),
      noInvoiceLogistic: teks(shipment?.no_invoice_logistic),
      dateInvoiceLogistic: tanggal(kartu.tahapAkhir?.dateInvoiceLogistic),
      invoiceLogistic: null,
      proofPaymentLogistic: null,
      workcodePdff: kartu.workcode,
    };
  });

  for (const shipment of konteks.shipmentTanpaKartu) {
    rows.push({
      id: `shipment-${shipment.id}`,
      codeShipment: teks(shipment.kode_shipment),
      cityCountry: '',
      currency: mataUangShipment(shipment),
      logisticName: teks(shipment.freight_forwarder),
      noInvoiceLogistic: teks(shipment.no_invoice_logistic),
      dateInvoiceLogistic: '',
      invoiceLogistic: null,
      proofPaymentLogistic: null,
      workcodePdff: '',
    });
  }

  return rows.sort(
    (a, b) =>
      b.dateInvoiceLogistic.localeCompare(a.dateInvoiceLogistic) ||
      a.codeShipment.localeCompare(b.codeShipment) ||
      a.workcodePdff.localeCompare(b.workcodePdff),
  );
}

function invoiceUntukKartu(
  shipment: ShipmentApi | undefined,
  kartu: KartuPdff,
): InvoiceShipmentApi | undefined {
  if (!shipment) return undefined;
  const cocok = shipment.invoices.filter(
    (invoice) =>
      (teks(invoice.design_code) !== '' &&
        normalDesign(invoice.design_code) === normalDesign(kartu.detail.designCode)) ||
      normal(invoice.nama_product) === normal(kartu.productName),
  );
  if (cocok.length === 1) return cocok[0];
  if (cocok.length > 1) return undefined;
  return shipment.invoices.length === 1 ? shipment.invoices[0] : undefined;
}

function hitungHppWhiteLabel(
  actualProduct: number | null,
  actualLogistic: number | null,
  totalPcsShipment: number | null,
): number | null {
  if (actualProduct === null || actualLogistic === null || !totalPcsShipment || totalPcsShipment <= 0) {
    return null;
  }
  return actualProduct / totalPcsShipment + actualLogistic / totalPcsShipment;
}

function petakanHpp(sumber: SumberMasterData, konteks: KonteksShipment): BarisHpp[] {
  const rows: BarisHpp[] = [];

  for (const { kartu } of sumber.whitelabel) {
    const shipment = konteks.shipmentUntukKartu.get(kartu.id);
    const invoice = invoiceUntukKartu(shipment, kartu);
    const pcsKartu = totalPcs(kartu);
    const totalPcsShipment = pcsKartu > 0 ? pcsKartu : angkaPositif(shipment?.total_pcs);
    const pricePerKg = angkaPositif(shipment?.harga_per_kg);
    const totalKg = angkaPositif(shipment?.total_kg);
    const logisticDariShipment =
      pricePerKg !== null && totalKg !== null ? pricePerKg * totalKg : null;
    const actualLogistic = angka(kartu.tahapAkhir?.totalPaymentLogistic) ?? logisticDariShipment;
    const actualProduct = angka(kartu.tahapAkhir?.totalPaymentProduct);
    const kursUnik = unikTeks((shipment?.invoices ?? []).map((i) => String(i.kurs ?? '')));
    const kurs = angka(invoice?.kurs) ?? (kursUnik.length === 1 ? angka(kursUnik[0]) : null);
    const totalPrice =
      invoice !== undefined
        ? angkaAtauNol(invoice.qty) * angkaAtauNol(invoice.harga_per_pcs)
        : shipment && shipment.invoices.length > 0
          ? shipment.invoices.reduce(
              (total, item) => total + angkaAtauNol(item.qty) * angkaAtauNol(item.harga_per_pcs),
              0,
            )
          : actualProduct !== null && kurs !== null && kurs !== 0
            ? actualProduct / kurs
            : null;

    rows.push({
      id: `wl-card-${kartu.id}`,
      codeShipment: teks(kartu.tahapAkhir?.kodeShipmentLivou),
      currency: mataUangShipment(shipment),
      pricePerKg,
      totalKg,
      totalPaymentLogistic: actualLogistic,
      actualIdrPaidLogistic: actualLogistic,
      proofNotaLogistic: null,
      proofPaymentLogistic: null,
      namaSupplier: kartu.namaVendor || teks(invoice?.nama_supplier),
      totalPcs: totalPcsShipment,
      totalPrice,
      actualIdrPaidProduct: actualProduct,
      skuSupplier: teks(invoice?.sku_supplier),
      proofNotaProduct: null,
      proofPaymentProduct: null,
      workcodePdff: kartu.workcode,
      namaProduct: kartu.productName,
      pcs: pcsKartu > 0 ? pcsKartu : angkaPositif(invoice?.qty),
      pricePerPcs:
        angka(invoice?.harga_per_pcs) ??
        (totalPrice !== null && pcsKartu > 0 ? totalPrice / pcsKartu : null),
      kurs,
      gramPerPcs: angkaPositif(invoice?.gram_per_pcs),
      hpp: hitungHppWhiteLabel(actualProduct, actualLogistic, totalPcsShipment),
    });
  }

  for (const shipment of konteks.shipmentTanpaKartu) {
    const pricePerKg = angkaPositif(shipment.harga_per_kg);
    const totalKg = angkaPositif(shipment.total_kg);
    const actualLogistic =
      pricePerKg !== null && totalKg !== null ? pricePerKg * totalKg : null;
    const totalPcsShipment = angkaPositif(shipment.total_pcs);
    const actualProduct =
      shipment.invoices.length > 0 &&
      shipment.invoices.every((invoice) => angka(invoice.subtotal_idr) !== null)
        ? shipment.invoices.reduce((total, invoice) => total + angkaAtauNol(invoice.subtotal_idr), 0)
        : null;
    const kursUnik = unikTeks(shipment.invoices.map((i) => String(i.kurs ?? '')));
    const invoiceTunggal = shipment.invoices.length === 1 ? shipment.invoices[0] : undefined;

    rows.push({
      id: `shipment-${shipment.id}`,
      codeShipment: teks(shipment.kode_shipment),
      currency: mataUangShipment(shipment),
      pricePerKg,
      totalKg,
      totalPaymentLogistic: actualLogistic,
      actualIdrPaidLogistic: actualLogistic,
      proofNotaLogistic: null,
      proofPaymentLogistic: null,
      namaSupplier: gabungUnik(shipment.invoices.map((i) => i.nama_supplier)),
      totalPcs: totalPcsShipment,
      totalPrice:
        shipment.invoices.length > 0
          ? shipment.invoices.reduce(
              (total, invoice) => total + angkaAtauNol(invoice.qty) * angkaAtauNol(invoice.harga_per_pcs),
              0,
            )
          : null,
      actualIdrPaidProduct: actualProduct,
      skuSupplier: gabungUnik(shipment.invoices.map((i) => i.sku_supplier)),
      proofNotaProduct: null,
      proofPaymentProduct: null,
      workcodePdff: '',
      namaProduct: gabungUnik(shipment.invoices.map((i) => i.nama_product)),
      pcs: totalPcsShipment,
      pricePerPcs: angka(invoiceTunggal?.harga_per_pcs),
      kurs: kursUnik.length === 1 ? angka(kursUnik[0]) : null,
      gramPerPcs: angkaPositif(invoiceTunggal?.gram_per_pcs),
      hpp: hitungHppWhiteLabel(actualProduct, actualLogistic, totalPcsShipment),
    });
  }

  return rows.sort(
    (a, b) =>
      a.namaProduct.localeCompare(b.namaProduct, 'id') ||
      a.codeShipment.localeCompare(b.codeShipment) ||
      a.id.localeCompare(b.id),
  );
}

// ===== BOM + HPP Production =====

interface LapisanFifo {
  qty: number;
  harga: number;
}

interface HasilFifo {
  harga: number | null;
  biaya: number | null;
}

function alokasiFifo(
  lapisan: Map<number, LapisanFifo[]>,
  materialId: number | null,
  usage: number,
): HasilFifo {
  if (materialId === null || usage <= 0) return { harga: null, biaya: null };
  const layers = lapisan.get(materialId) ?? [];
  let sisa = usage;
  let biaya = 0;
  for (const layer of layers) {
    if (sisa <= 0) break;
    const dipakai = Math.min(layer.qty, sisa);
    if (dipakai <= 0) continue;
    layer.qty -= dipakai;
    sisa -= dipakai;
    biaya += dipakai * layer.harga;
  }
  if (sisa > 1e-9) return { harga: null, biaya: null };
  return { harga: biaya / usage, biaya };
}

interface BahanBom {
  materialId: number | null;
  kategori: string;
  kodeMaterial: string;
  jenisMaterial: string;
  namaMaterial: string;
  variasiMaterial: string;
  qtyPerUnit: number;
  unit: string;
  scope: string;
  appliesTo: string;
  jumlahVarian: number;
  usage: number;
}

function scopeDariVarian(
  kartu: KartuPdff,
  varian: { warna: string; kode: string; ukuran: string; qty: number }[],
): { scope: string; appliesTo: string } {
  const semua = barisVarian(kartu);
  if (varian.length === semua.length) return { scope: 'all', appliesTo: 'All Variants' };
  const warna = unikTeks(varian.map((v) => v.warna));
  const ukuran = unikTeks(varian.map((v) => v.ukuran));
  if (warna.length === 1) return { scope: 'by_color', appliesTo: warna[0] };
  if (ukuran.length === 1) return { scope: 'selected', appliesTo: ukuran[0] };
  return { scope: 'selected', appliesTo: [...warna, ...ukuran].join(', ') };
}

function bahanDariRegister(
  kartu: KartuPdff,
  produk: ProdukApi,
  materialPerId: Map<number, MaterialMasterApi>,
): BahanBom[] {
  const varianKartu = barisVarian(kartu);
  const grup = new Map<
    string,
    {
      materialId: number;
      qty: number;
      jenis: string;
      tipe: string;
      nama: string;
      satuan: string;
      varian: typeof varianKartu;
    }
  >();

  for (const bom of produk.bom ?? []) {
    if (bom.no_need || bom.raw_material_id === null || angkaAtauNol(bom.qty_per_pcs) <= 0) continue;
    const cocok = varianKartu.filter(
      (v) =>
        v.ukuran === bom.size &&
        ((bom.warna_kode && v.kode === bom.warna_kode) || normal(v.warna) === normal(bom.warna)),
    );
    if (cocok.length === 0) continue;
    const qty = angkaAtauNol(bom.qty_per_pcs);
    const kunci = [
      bom.raw_material_id,
      qty,
      teks(bom.jenis),
      teks(bom.tipe),
      teks(bom.nama),
      teks(bom.satuan),
    ].join('|');
    const existing = grup.get(kunci);
    if (existing) {
      for (const varian of cocok) {
        if (!existing.varian.some((v) => v.kunci === varian.kunci)) existing.varian.push(varian);
      }
    } else {
      grup.set(kunci, {
        materialId: bom.raw_material_id,
        qty,
        jenis: teks(bom.jenis),
        tipe: teks(bom.tipe),
        nama: teks(bom.nama),
        satuan: teks(bom.satuan),
        varian: [...cocok],
      });
    }
  }

  return [...grup.values()].map((item) => {
    const material = materialPerId.get(item.materialId);
    const scope = scopeDariVarian(kartu, item.varian);
    const satuanCocok =
      !material || !item.satuan || normal(material.satuan) === normal(item.satuan);
    return {
      materialId: satuanCocok ? item.materialId : null,
      kategori: kategoriMaterial(material?.tipe ?? item.tipe),
      kodeMaterial: teks(material?.kode_bahan),
      jenisMaterial: teks(material?.jenis) || item.jenis,
      namaMaterial: teks(material?.nama) || item.nama,
      variasiMaterial: '',
      qtyPerUnit: item.qty,
      unit: item.satuan || teks(material?.satuan),
      scope: scope.scope,
      appliesTo: scope.appliesTo,
      jumlahVarian: item.varian.length,
      usage: item.varian.reduce((total, varian) => total + item.qty * varian.qty, 0),
    };
  });
}

function materialDariNama(
  materials: MaterialMasterApi[],
  nama: string,
): MaterialMasterApi | undefined {
  const cocok = materials.filter((material) => normal(material.nama) === normal(nama));
  return cocok.length === 1 ? cocok[0] : undefined;
}

function bahanDariSnapshot(
  kartu: KartuPdff,
  materials: MaterialMasterApi[],
): BahanBom[] {
  const rows: BahanBom[] = [];
  const semuaVarian = barisVarian(kartu);
  for (const kain of kartu.detail.kain) {
    const perQty = new Map<number, typeof semuaVarian>();
    for (const warna of kartu.detail.warna) {
      const spec = kain.perWarna[warna.kode];
      if (!spec || spec.perPcs <= 0) continue;
      const varian = semuaVarian.filter((v) => v.kode === warna.kode);
      perQty.set(spec.perPcs, [...(perQty.get(spec.perPcs) ?? []), ...varian]);
    }
    for (const [qty, varian] of perQty) {
      const material = materialDariNama(materials, kain.nama);
      const scope = scopeDariVarian(kartu, varian);
      rows.push({
        materialId:
          material && normal(material.satuan) === normal(kain.satuan || material.satuan)
            ? material.id
            : null,
        kategori: kategoriMaterial(material?.tipe ?? 'kain'),
        kodeMaterial: teks(material?.kode_bahan),
        jenisMaterial: teks(material?.jenis),
        namaMaterial: kain.nama,
        variasiMaterial: '',
        qtyPerUnit: qty,
        unit: kain.satuan || teks(material?.satuan),
        scope: scope.scope,
        appliesTo: scope.appliesTo,
        jumlahVarian: varian.length,
        usage: varian.reduce((total, item) => total + qty * item.qty, 0),
      });
    }
  }

  for (const aksesori of kartu.detail.aksesori) {
    if (!teks(aksesori.nama) || normal(aksesori.nama) === 'no need' || aksesori.perPcs <= 0) continue;
    const material = materialDariNama(materials, aksesori.nama);
    const berlaku = teks(aksesori.berlaku);
    const warnaCocok = semuaVarian.filter(
      (v) => normal(v.warna) === normal(berlaku) || normal(v.kode) === normal(berlaku),
    );
    const ukuranCocok = semuaVarian.filter((v) => normal(v.ukuran) === normal(berlaku));
    const varian =
      warnaCocok.length > 0 ? warnaCocok : ukuranCocok.length > 0 ? ukuranCocok : semuaVarian;
    const scope =
      varian.length === semuaVarian.length
        ? { scope: 'all', appliesTo: 'All Variants' }
        : scopeDariVarian(kartu, varian);
    rows.push({
      materialId:
        material && normal(material.satuan) === normal(aksesori.satuan || material.satuan)
          ? material.id
          : null,
      kategori: kategoriMaterial(material?.tipe ?? 'aksesoris'),
      kodeMaterial: teks(material?.kode_bahan),
      jenisMaterial: teks(material?.jenis) || teks(aksesori.jenis),
      namaMaterial: aksesori.nama,
      variasiMaterial: teks(aksesori.varian) === '—' ? '' : teks(aksesori.varian),
      qtyPerUnit: aksesori.perPcs,
      unit: aksesori.satuan || teks(material?.satuan),
      scope: scope.scope,
      appliesTo: scope.appliesTo,
      jumlahVarian: varian.length,
      usage: varian.reduce((total, item) => total + aksesori.perPcs * item.qty, 0),
    });
  }

  return rows;
}

function petakanBomDanHppProduction(sumber: SumberMasterData): {
  rows: BarisBom[];
  hppPerKartu: Map<string, number | null>;
} {
  const materialPerId = new Map(sumber.master.materials.map((m) => [m.id, m]));
  const lapisan = new Map<number, LapisanFifo[]>();
  for (const batch of [...sumber.master.batches].sort(
    (a, b) => tanggal(a.tgl_masuk).localeCompare(tanggal(b.tgl_masuk)) || a.id - b.id,
  )) {
    const qty = angkaAtauNol(batch.qty_sisa);
    const harga = angka(batch.harga_satuan);
    if (qty <= 0 || harga === null) continue;
    lapisan.set(batch.raw_material_id, [
      ...(lapisan.get(batch.raw_material_id) ?? []),
      { qty, harga },
    ]);
  }

  const kartuUrut = [...sumber.production].sort(
    (a, b) =>
      a.kartu.dateRequest.localeCompare(b.kartu.dateRequest) ||
      a.kartu.workcode.localeCompare(b.kartu.workcode) ||
      a.kartu.id.localeCompare(b.kartu.id),
  );
  const rows: BarisBom[] = [];
  const hppPerKartu = new Map<string, number | null>();

  for (const { kartu } of kartuUrut) {
    const produk = produkRegisterUntukKartu(sumber.register, kartu);
    const bahan = produk
      ? bahanDariRegister(kartu, produk, materialPerId)
      : bahanDariSnapshot(kartu, sumber.master.materials);
    const pcsKartu = totalPcs(kartu);
    let totalBiaya = 0;
    // Resep Register hanya lengkap bila setiap varian kartu punya keputusan
    // BOM (termasuk no-need). Produk terdaftar tanpa BOM, atau size kartu
    // yang belum ada di Register, tidak boleh menghasilkan HPP CMT saja.
    const resepRegisterLengkap =
      produk !== undefined &&
      (produk.bom ?? []).length > 0 &&
      barisVarian(kartu).every((varian) =>
        (produk.bom ?? []).some(
          (bom) =>
            bom.size === varian.ukuran &&
            ((bom.warna_kode && bom.warna_kode === varian.kode) ||
              normal(bom.warna) === normal(varian.warna)),
        ),
      );
    let lengkap = pcsKartu > 0 && (resepRegisterLengkap || (!produk && bahan.length > 0));

    bahan.forEach((item, index) => {
      const fifo = alokasiFifo(lapisan, item.materialId, item.usage);
      const benang = normal(item.jenisMaterial).startsWith('benang');
      const totalCost = benang ? null : fifo.biaya;
      if (!benang) {
        if (totalCost === null) lengkap = false;
        else totalBiaya += totalCost;
      }
      rows.push({
        id: `bom-${kartu.id}-${index}-${item.materialId ?? normal(item.namaMaterial)}`,
        workcodePdff: kartu.workcode,
        namaProduct: kartu.productName,
        kategori: item.kategori,
        kodeMaterial: item.kodeMaterial,
        jenisMaterial: item.jenisMaterial,
        namaMaterial: item.namaMaterial,
        variasiMaterial: item.variasiMaterial,
        qtyPerUnit: item.qtyPerUnit,
        unit: item.unit,
        scope: item.scope,
        appliesTo: item.appliesTo,
        jumlahVarian: item.jumlahVarian,
        jumlahPcs: pcsKartu,
        fifoPricePerUnit: fifo.harga,
        totalUsage: item.usage,
        totalCost,
      });
    });

    const cmt = angka(kartu.detail.ongkosJahit?.perPcs);
    if (cmt !== null && cmt > 0) {
      totalBiaya += cmt * pcsKartu;
      rows.push({
        id: `bom-${kartu.id}-cmt`,
        workcodePdff: kartu.workcode,
        namaProduct: kartu.productName,
        kategori: 'cmt_cost',
        kodeMaterial: '',
        jenisMaterial: 'real',
        namaMaterial: 'Ongkos Jahit',
        variasiMaterial: '',
        qtyPerUnit: 1,
        unit: 'pcs',
        scope: 'all',
        appliesTo: 'All Variants',
        jumlahVarian: barisVarian(kartu).length,
        jumlahPcs: pcsKartu,
        fifoPricePerUnit: cmt,
        totalUsage: pcsKartu,
        totalCost: cmt * pcsKartu,
      });
    } else {
      lengkap = false;
    }

    hppPerKartu.set(kartu.id, lengkap ? totalBiaya / pcsKartu : null);
  }

  return { rows, hppPerKartu };
}

// ===== Barang Datang + Production Fulfillment =====

function kedatanganFinal(simpanan: SimpananKartu): Kedatangan[] {
  return [...simpanan.kedatangan]
    .filter((item) => item.status === 'final')
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal) || a.urut - b.urut);
}

function totalDatang(kedatangan: Kedatangan): number {
  return Object.values(kedatangan.datang).reduce(
    (total, qty) => total + Math.max(0, angkaAtauNol(qty)),
    0,
  );
}

function petakanBarangDatang(sumber: SumberMasterData): BarisBarangDatang[] {
  const rows: BarisBarangDatang[] = [];

  const tambah = (
    items: KartuMasterData[],
    sourceProduction: 'production' | 'white_label',
  ) => {
    for (const { kartu, simpanan } of items) {
      const varian = barisVarian(kartu);
      const kumulatif = new Map<string, number>();
      for (const kedatangan of kedatanganFinal(simpanan)) {
        const varianDatang = varian
          .map((item) => ({ item, qty: Math.max(0, angkaAtauNol(kedatangan.datang[item.kunci])) }))
          .filter((item) => item.qty > 0);
        const total = totalDatang(kedatangan);

        for (const { item, qty } of varianDatang) {
          const sebelum = kumulatif.get(item.kunci) ?? 0;
          const sesudah = sebelum + qty;
          kumulatif.set(item.kunci, sesudah);

          let kondisi = '';
          if (sourceProduction === 'white_label') {
            const suratQty = angka(kedatangan.suratJalanQty);
            if (suratQty !== null) kondisi = total === suratQty ? 'Sesuai' : 'Tidak Sesuai';
          } else {
            const cutting = angka(simpanan.cuttingPcs[item.kunci]);
            if (cutting !== null && cutting > 0) {
              if (sesudah === cutting) kondisi = 'Sesuai';
              else if (sesudah > cutting) kondisi = 'Tidak Sesuai';
              else if (kartu.stage !== 'receive' || teks(kartu.tahapAkhir?.solution)) {
                kondisi = 'Tidak Sesuai';
              }
            }
          }

          rows.push({
            id: `datang-${sourceProduction}-${kartu.id}-${kedatangan.urut}-${item.kunci}`,
            workcodePdff: kartu.workcode,
            namaProduct: kartu.productName,
            warnaProduct: item.warna,
            sizeProduct: item.ukuran,
            brand: kartu.brand,
            sourceProduction,
            kategoriVendor: kategoriVendorSlug(sourceProduction, kartu.kategoriVendor),
            supplier: kartu.namaVendor,
            tanggalTerima: tanggal(kedatangan.tanggal),
            buktiTerima: null,
            suratJalan: null,
            // suratJalanQty adalah total satu kedatangan. Hanya aman
            // ditampilkan pada grain varian bila kedatangan itu satu varian.
            suratJalanQty:
              varianDatang.length === 1 ? angka(kedatangan.suratJalanQty) : null,
            realTerimaQty: qty,
            kondisiTerakhir: kondisi,
            registerStockToPdff: null,
            uploadPos: null,
          });
        }
      }
    }
  };

  tambah(sumber.production, 'production');
  tambah(sumber.whitelabel, 'white_label');
  return rows.sort(
    (a, b) =>
      b.tanggalTerima.localeCompare(a.tanggalTerima) ||
      a.workcodePdff.localeCompare(b.workcodePdff) ||
      a.warnaProduct.localeCompare(b.warnaProduct, 'id') ||
      a.sizeProduct.localeCompare(b.sizeProduct, 'id'),
  );
}

function petakanProductionFulfillment(
  sumber: SumberMasterData,
  hppProduction: Map<string, number | null>,
  hppWhiteLabel: Map<string, number | null>,
): BarisPdff[] {
  const rows: BarisPdff[] = [];

  const tambah = (
    items: KartuMasterData[],
    sourceProduction: 'production' | 'white_label',
  ) => {
    for (const { kartu, simpanan } of items) {
      const final = kedatanganFinal(simpanan);
      const totalRealPcs = final.reduce((total, item) => total + totalDatang(item), 0);
      const cuttingValues = Object.values(simpanan.cuttingPcs)
        .map((qty) => angka(qty))
        .filter((qty): qty is number => qty !== null);
      const cuttingTotalPcs =
        cuttingValues.length > 0 ? cuttingValues.reduce((total, qty) => total + qty, 0) : null;

      let kesesuaian = '';
      if (sourceProduction === 'production') {
        if (cuttingTotalPcs !== null && cuttingTotalPcs > 0 && final.length > 0) {
          if (totalRealPcs === cuttingTotalPcs) kesesuaian = 'Sesuai';
          else if (
            totalRealPcs > cuttingTotalPcs ||
            kartu.stage !== 'receive' ||
            teks(kartu.tahapAkhir?.solution)
          ) {
            kesesuaian = 'Tidak Sesuai';
          }
        }
      } else if (
        final.length > 0 &&
        final.every((item) => angka(item.suratJalanQty) !== null)
      ) {
        const suratTotal = final.reduce(
          (total, item) => total + angkaAtauNol(item.suratJalanQty),
          0,
        );
        if (totalRealPcs === suratTotal) kesesuaian = 'Sesuai';
        else if (
          totalRealPcs > suratTotal ||
          kartu.stage !== 'receive' ||
          teks(kartu.tahapAkhir?.solution)
        ) {
          kesesuaian = 'Tidak Sesuai';
        }
      }

      const register = produkRegisterUntukKartu(sumber.register, kartu);
      const hpp =
        sourceProduction === 'production'
          ? (hppProduction.get(kartu.id) ?? null)
          : (hppWhiteLabel.get(kartu.id) ?? null);

      rows.push({
        id: kartu.id,
        workcodePdff: kartu.workcode,
        productName: kartu.productName,
        fotoProduct: register ? fotoUrl(register.foto_path) : null,
        batch: kartu.batch,
        dateRequest: kartu.dateRequest,
        brand: kartu.brand,
        sourceProduction,
        kategoriVendor: kategoriVendorSlug(sourceProduction, kartu.kategoriVendor),
        namaVendor: kartu.namaVendor,
        skuDesign: kartu.detail.designCode,
        pic: kartu.pic,
        proofRegisterPlanPdff: null,
        suratJalan: null,
        buktiCuttingVendor: null,
        cuttingTotalPcs,
        registerCuttingPdff: null,
        kodeShipmentLivou: teks(kartu.tahapAkhir?.kodeShipmentLivou),
        dateInvoiceLogistic: tanggal(kartu.tahapAkhir?.dateInvoiceLogistic),
        invoiceLogistic: null,
        proofPaymentLogistic: null,
        tanggalTerima: final.length > 0 ? tanggal(final[final.length - 1].tanggal) : '',
        jumlahDatang: final.length,
        totalRealPcs,
        kesesuaianRealStock: kesesuaian,
        solution: teks(kartu.tahapAkhir?.solution),
        logSolution: teks(kartu.tahapAkhir?.logSolution),
        dateInvoiceProduct: tanggal(kartu.tahapAkhir?.dateInvoiceProduct),
        invoiceProduct: null,
        flowTransaction: flowSlug(kartu.tahapAkhir?.flowTransaction),
        proofPaymentProduct: null,
        proofReimburse: null,
        proofKalkulasiHpp: null,
        proofKalkulasiSellingPrice: null,
        proofUploadEcommerce: null,
        jumlahUploadPos: angka(kartu.tahapAkhir?.jumlahUploadPos),
        uploadPos: null,
        // Stage Finance Validate tidak menyimpan tanggal validasi terpisah.
        financeValidateProducts: '',
        financeValidateLogistics: '',
        hpp,
        sellingPrice: hpp === null ? null : hpp * MARGIN_HARGA_JUAL,
      });
    }
  };

  tambah(sumber.production, 'production');
  tambah(sumber.whitelabel, 'white_label');
  return rows.sort(
    (a, b) =>
      b.dateRequest.localeCompare(a.dateRequest) ||
      a.workcodePdff.localeCompare(b.workcodePdff) ||
      a.id.localeCompare(b.id),
  );
}

/** Satu-satunya pintu mapper Master Data. */
export function petakanMasterData(sumber: SumberMasterData): HasilMasterData {
  const konteks = konteksShipment(sumber);
  const hpp = petakanHpp(sumber, konteks);
  const bom = petakanBomDanHppProduction(sumber);
  const hppWhiteLabelPerKartu = new Map(
    hpp
      .filter((row) => row.id.startsWith('wl-card-'))
      .map((row) => [row.id.slice('wl-card-'.length), row.hpp]),
  );

  return {
    material: petakanMaterial(sumber.master),
    product: petakanProduct(sumber),
    whitelabel: petakanWhitelabel(sumber, konteks),
    productionFulfillment: petakanProductionFulfillment(
      sumber,
      bom.hppPerKartu,
      hppWhiteLabelPerKartu,
    ),
    hpp,
    barangDatang: petakanBarangDatang(sumber),
    bomHpp: bom.rows,
  };
}
