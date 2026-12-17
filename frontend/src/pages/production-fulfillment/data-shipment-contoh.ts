// Data shipment contoh untuk papan Progress dan Report HPP & Harga Jual.
//
// Master Data HPP White Label TIDAK memakai file ini lagi: halaman itu
// membaca kartu White Label + shipment database lewat lib/masterData.ts.
// Fixture ini dipertahankan terpisah supaya permukaan yang masih contoh tidak
// menyeret data contoh kembali ke Master Data.

export interface BarisShipmentContoh {
  id: number;
  // ---- Logistik (satu nota per shipment; berulang antar baris) ----
  codeShipment: string;
  currency: string;
  pricePerKg: number;
  totalKg: number;
  totalPaymentLogistic: number;
  actualIdrPaidLogistic: number;
  proofNotaLogistic: string | null;
  proofPaymentLogistic: string | null;
  // ---- Supplier & produk (satu baris = satu design) ----
  namaSupplier: string;
  totalPcs: number;
  totalPrice: number;
  actualIdrPaidProduct: number;
  skuSupplier: string;
  proofNotaProduct: string | null;
  proofPaymentProduct: string | null;
  // ---- Produk ----
  /** Workcode PDFF — penanda batch produksi. Sebelumnya bernama SKU Product. */
  workcodePdff: string;
  namaProduct: string;
  pcs: number;
  pricePerPcs: number;
  kurs: number;
  gramPerPcs: number;
}

export const BARIS_SHIPMENT_CONTOH: BarisShipmentContoh[] = [
  {
    id: 1,
    // Baris 1 dan 2 berbagi shipment yang sama → nilai logistiknya identik.
    codeShipment: 'SH-CN-2609-002',
    currency: 'CNY',
    pricePerKg: 28000,
    totalKg: 12.5,
    totalPaymentLogistic: 350000,
    actualIdrPaidLogistic: 350000,
    proofNotaLogistic: 'contoh',
    proofPaymentLogistic: 'contoh',
    namaSupplier: 'Guangzhou Fashion Co.',
    totalPcs: 80,
    totalPrice: 4200,
    actualIdrPaidProduct: 9450000,
    skuSupplier: 'GF-MD-2201',
    proofNotaProduct: 'contoh',
    proofPaymentProduct: 'contoh',
    workcodePdff: 'LVU-DRS-02-CRM-B01-WL',
    namaProduct: 'Midi Dress',
    pcs: 50,
    pricePerPcs: 52,
    kurs: 2250,
    gramPerPcs: 250,
  },
  {
    id: 2,
    codeShipment: 'SH-CN-2609-002',
    currency: 'CNY',
    pricePerKg: 28000,
    totalKg: 12.5,
    totalPaymentLogistic: 350000,
    actualIdrPaidLogistic: 350000,
    proofNotaLogistic: 'contoh',
    proofPaymentLogistic: 'contoh',
    namaSupplier: 'Guangzhou Fashion Co.',
    totalPcs: 80,
    totalPrice: 4200,
    actualIdrPaidProduct: 9450000,
    skuSupplier: 'GF-TP-1180',
    proofNotaProduct: 'contoh',
    proofPaymentProduct: 'contoh',
    workcodePdff: 'LVU-TOP-11-EBK-B02-WL',
    namaProduct: 'Rowe Tee',
    pcs: 30,
    pricePerPcs: 42,
    kurs: 2250,
    gramPerPcs: 200,
  },
  {
    id: 3,
    codeShipment: 'SH-TH-2609-001',
    currency: 'THB',
    pricePerKg: 31000,
    totalKg: 8,
    totalPaymentLogistic: 248000,
    actualIdrPaidLogistic: 248000,
    proofNotaLogistic: 'contoh',
    proofPaymentLogistic: null,
    namaSupplier: 'Bangkok Apparel Ltd.',
    totalPcs: 60,
    totalPrice: 18500,
    actualIdrPaidProduct: 8880000,
    skuSupplier: 'BA-TP-0912',
    proofNotaProduct: 'contoh',
    proofPaymentProduct: 'contoh',
    workcodePdff: 'LVU-TOP-11-EBK-B02-WL',
    namaProduct: 'Rowe Tee',
    pcs: 60,
    pricePerPcs: 95,
    kurs: 480,
    gramPerPcs: 200,
  },
  {
    id: 4,
    codeShipment: 'SH-ID-2609-003',
    currency: 'IDR',
    pricePerKg: 15000,
    totalKg: 5.2,
    totalPaymentLogistic: 78000,
    // Mata uang IDR → kurs 1, jadi nilai asli dan Rupiahnya sama.
    actualIdrPaidLogistic: 78000,
    proofNotaLogistic: 'contoh',
    proofPaymentLogistic: 'contoh',
    namaSupplier: 'Supplier Lokal Bandung',
    totalPcs: 40,
    totalPrice: 2400000,
    actualIdrPaidProduct: 2400000,
    skuSupplier: 'SL-BT-0031',
    proofNotaProduct: 'contoh',
    proofPaymentProduct: null,
    workcodePdff: 'LVU-BTM-04-SBK-B01-WL',
    namaProduct: 'Aline Pants',
    pcs: 40,
    pricePerPcs: 60000,
    kurs: 1,
    gramPerPcs: 320,
  },
  // Baris ini milik Luna Pants, kartu White Label yang ada di stage hpp-price.
  // Tanpa baris ini, mode White Label di kartu popup tidak punya apa pun untuk
  // ditampilkan: kartu WL tidak punya field kodeShipmentLivou, jadi satu-satunya
  // cara memasangkannya ke data shipment adalah lewat nama produk.
  // HPP = 5.200.000/40 + 78.000/40 = 130.000 + 1.950 = 131.950.
  {
    id: 5,
    codeShipment: 'SH-ID-2609-004',
    currency: 'IDR',
    pricePerKg: 15000,
    totalKg: 5.2,
    totalPaymentLogistic: 78000,
    actualIdrPaidLogistic: 78000,
    proofNotaLogistic: 'contoh',
    proofPaymentLogistic: 'contoh',
    namaSupplier: 'Supplier Lokal Bandung',
    totalPcs: 40,
    totalPrice: 5200000,
    actualIdrPaidProduct: 5200000,
    skuSupplier: 'SL-PT-0032',
    proofNotaProduct: 'contoh',
    proofPaymentProduct: 'contoh',
    workcodePdff: 'PDFF_CSC-PNT-31_B-01_WHLB',
    namaProduct: 'Luna Pants',
    pcs: 40,
    pricePerPcs: 130000,
    kurs: 1,
    gramPerPcs: 280,
  },
];

