import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { rupiah, rupiahPresisi } from '@/lib/format';
import { cn } from '@/lib/utils';
import {
  ArrowUpDown,
  ChevronDown,
  ChevronRight,
  Download,
  Filter,
  ListFilter,
  Search,
  TriangleAlert,
} from 'lucide-react';
import {
  KARTU_PRODUCTION,
  KARTU_WHITELABEL,
  totalPcs,
  type KartuPdff,
} from './production-fulfillment/data-kanban';
import {
  barisShipmentUntuk,
  gerbangHpp,
  hppProduksi,
  MARGIN_HARGA_JUAL,
  type BarisShipmentRingkas,
} from './production-fulfillment/hpp';
import { BARIS_SHIPMENT_CONTOH } from './production-fulfillment/data-shipment-contoh';

// ===== Halaman "HPP & Harga Jual" (pratinjau, section Report) =====
//
// HPP hari ini tersebar di empat permukaan dengan butir yang berbeda-beda:
// papan (popup per kartu, harus diklik satu per satu), tabel 40 kolom (kolom
// `hpp`/`sellingPrice` tenggelam di antara 40 kolom), `/modul/hpp-baru` (per
// SHIPMENT, dan cuma White Label), dan Register Produk (harga jualnya literal,
// bukan dari `hpp.ts`). Tidak ada satu tempat pun yang menjawab "semua produk,
// HPP-nya berapa".
//
// Halaman ini menutup itu: SATU BARIS PER KARTU — 10 kartu Production + 8
// kartu White Label — dengan angka dari `gerbangHpp()`, mesin yang sama dengan
// popup kartu. Karena itu angkanya tidak mungkin berbeda dari yang dilihat di
// papan.
//
// Halaman ini TIDAK menghitung ulang apa pun. Kalau rumusnya perlu berubah,
// yang diubah `production-fulfillment/hpp.ts` — bukan berkas ini. Menyalin
// rumusnya ke sini akan membuat dua tempat bisa berbeda pendapat tanpa ada
// yang salah di layar.
//
// Nama berkas sengaja HppHargaJual.tsx, BUKAN Hpp.tsx/HPP.tsx: di sistem
// berkas yang tidak membedakan huruf besar-kecil (Windows), "Hpp.tsx" dan
// "HPP.tsx" adalah berkas yang SAMA — menulis ke Hpp.tsx pernah menimpa
// halaman HPP lama (255 baris) yang masih di-import App.tsx.
//
// Keputusan pemilik yang mengikat halaman ini:
//   - Kartu yang HPP-nya belum bisa dihitung tetap DITAMPILKAN berstatus
//     "Tertahan" beserta alasannya — justru itu yang perlu ditindak.
//   - Kolom angkanya `—`, BUKAN 0. 0 terbaca sebagai "produk ini gratis" dan
//     akan ikut disetujui tanpa ada yang merasa salah.
//   - Baris = KARTU, bukan workcode unik: dua kartu boleh ber-workcode sama,
//     dan menggabungkannya akan menyembunyikan salah satunya.
//
// Revisi pemilik 2026-10-08 (tiket `.scratch/hpp-harga-jual/issues/02`):
//   - Halaman pindah ke section REPORT (sidebar paling bawah, setelah
//     Progress) — bukan lagi Master Data.
//   - Kolom "Workcode" → "SKU Produk" (LVU-TOP-17), supaya riwayat HPP
//     lintas batch bisa dibaca per SKU.
//   - Klik baris → popup: tab "Perhitungan HPP" + tab "Riwayat HPP".
//
// Revisi pemilik 2026-12-10: tampilan "ringkasan + tabel fokus". Jumlah
// kartu tertahan menjadi fokus ringkasan, Produk + SKU + Batch digabung
// dalam satu kolom, kolom Keterangan dihilangkan dari tabel, perubahan HPP
// ditampilkan bila riwayatnya ada, dan detail dibuka sebagai panel kanan.
// Revisi 2026-12-17: tab filter di atas tabel dihilangkan atas pilihan
// pemilik — ringkasan dipertahankan. Toolbar tabel pindah ke kiri mengikuti
// pola tabel lain: pencarian, tombol Filter (submenu Sumber/Status),
// tombol Kolom (tampil/sembunyi kolom), lalu Export. Tombol "Lihat
// tertahan" di ringkasan tetap menyaring status Tertahan (klik lagi untuk
// kembali melihat semua).
//
// KONTRAK RIWAYAT (keputusan pemilik, 2026-10-08): HPP disimpan sebagai
// SNAPSHOT per SKU begitu kartu lanjut dari tahap HPP & Price — titik
// tulisnya `lanjutStage` di `PapanFulfillment.tsx`. Riwayat karena itu fakta
// yang tidak berubah: angkanya pasti sama dengan yang disetujui, bukan hasil
// hitung ulang yang bisa bergerak. App masih pratinjau data contoh, jadi
// `RIWAYAT_CONTOH` di bawah masih contoh — tapi bentuk datanya sudah bentuk
// snapshot yang sama, jadi saat DB tersambung tinggal mengganti sumbernya.

/**
 * SKU produk dari designCode kartu: `CSC-TOP-17` → `LVU-TOP-17`.
 *
 * Pola yang SAMA dengan `skuVarian()` di `data-kanban.ts` (prefix `LVU-` +
 * designCode tanpa `CSC-`), hanya tanpa akhiran warna-ukuran — di sini satu
 * SKU mewakili satu produk, karena itulah butir riwayat HPP-nya. `skuVarian`
 * tidak bisa dipakai (butuh kodeWarna + ukuran), dan `data-kanban.ts` sedang
 * dipegang pekerjaan lain — karena itu helper-nya hidup di sini. Kalau pola
 * SKU di `skuVarian` berubah, ubah juga yang ini.
 */
export function skuProduk(kartu: KartuPdff): string {
  return `LVU-${kartu.detail.designCode.replace(/^CSC-/, '')}`;
}

/** Satu baris tabel = satu kartu. Semua angka sudah jadi — tidak ada hitungan di render. */
export interface BarisHarga {
  /** `kartu.id` — kunci baris. Bukan workcode: ada kartu ber-workcode sama. */
  id: string;
  produk: string;
  /** SKU produk (LVU-TOP-17) — dari `skuProduk()`; juga kunci riwayat HPP. */
  sku: string;
  /** `kartu.batch` — entri riwayat dengan batch ini ditandai "ini". */
  batch: string;
  /**
   * Kartunya sendiri, bukan cuma id-nya. Popup butuh detail penuh (bahan,
   * warna, ongkos jahit), dan mencarinya ulang lewat id berarti jalur lookup
   * kedua yang bisa gagal tanpa error.
   */
  kartu: KartuPdff;
  /** Label TAMPILAN ('Production' / 'White Label'), bukan kode internal. */
  sumber: 'Production' | 'White Label';
  pcs: number;
  /** `null` kalau HPP belum bisa dihitung — JANGAN diubah jadi 0. */
  hpp: number | null;
  /** HPP × margin global; ikut `null` saat HPP-nya `null`. */
  hargaJual: number | null;
  status: 'Terhitung' | 'Tertahan';
  /** Alasan saat tertahan, `null` saat terhitung. */
  keterangan: string | null;
}

/**
 * Susun seluruh baris dari kartu + gerbang HPP.
 *
 * Fungsi terpisah dari komponennya supaya smoke test bisa memanggilnya
 * langsung — tabelnya dipaginasi 10 baris, jadi baris ke-11 dan seterusnya
 * (semua kartu White Label, termasuk Luna Pants) tidak pernah masuk markup
 * SSR. Angka yang hanya diperiksa lewat markup halaman 1 akan hijau tanpa
 * menguji apa pun.
 */
export function susunBaris(): BarisHarga[] {
  const produksi: BarisHarga[] = KARTU_PRODUCTION.map((kartu) => {
    const g = gerbangHpp(kartu, 'production', kartu.detail.ongkosJahit);
    return {
      id: kartu.id,
      produk: kartu.productName,
      sku: skuProduk(kartu),
      batch: kartu.batch,
      kartu,
      sumber: 'Production',
      pcs: totalPcs(kartu),
      hpp: g.hpp,
      hargaJual: g.sellingPrice,
      status: g.bolehLanjut ? 'Terhitung' : 'Tertahan',
      keterangan: g.alasan,
    };
  });

  const whiteLabel: BarisHarga[] = KARTU_WHITELABEL.map((kartu) => {
    const { baris: shipment, produkAmbigu } = barisShipmentUntuk(kartu, BARIS_SHIPMENT_CONTOH);
    const g = gerbangHpp(kartu, 'whitelabel', undefined, shipment ?? undefined);

    // Ambigu berarti ada LEBIH DARI SATU baris shipment yang cocok. Gerbang
    // mengosongkan HPP-nya (angka kartu lain lebih berbahaya daripada tidak
    // ada angka), tapi alasannya beda dari "belum ada data": di sini datanya
    // ADA dan orang harus memutuskan mana yang benar. Kalimatnya sengaja sama
    // persis dengan `SeksiHppPrice.tsx` — dua halaman yang menyebut masalah
    // yang sama dengan kata berbeda akan terbaca sebagai dua masalah.
    const boleh = g.bolehLanjut && produkAmbigu === null;
    return {
      id: kartu.id,
      produk: kartu.productName,
      sku: skuProduk(kartu),
      batch: kartu.batch,
      kartu,
      sumber: 'White Label',
      pcs: totalPcs(kartu),
      hpp: g.hpp,
      hargaJual: g.sellingPrice,
      status: boleh ? 'Terhitung' : 'Tertahan',
      keterangan: produkAmbigu
        ? `Ada lebih dari satu baris shipment untuk "${produkAmbigu}". HPP sengaja dikosongkan — angka kartu yang lain lebih berbahaya daripada tidak ada angka.`
        : g.alasan,
    };
  });

  return [...produksi, ...whiteLabel];
}

// ===== Riwayat HPP per SKU =====

/**
 * Satu entri riwayat = satu snapshot HPP saat kartu keluar dari HPP & Price.
 *
 * Bentuknya sengaja persis seperti snapshot yang nanti disimpan ke DB:
 * angka HPP dan harga jual DISIMPAN, bukan dihitung ulang dari kartu lama.
 * Kartu lama bisa saja sudah berubah spesifikasinya; yang benar dibaca di
 * riwayat adalah angka yang disetujui saat itu.
 */
export interface EntriRiwayat {
  batch: string;
  tanggal: string;
  pcs: number;
  hpp: number;
  hargaJual: number;
  /**
   * Rincian perhitungan snapshot ini, supaya batch lama bisa dibuka dan
   * dilihat hitungannya — bukan cuma angka akhirnya. Jumlah `biaya` semua
   * baris harus sama dengan `hpp × pcs`.
   */
  perhitungan?: { komponen: string; keterangan: string; biaya: number }[];
}

/**
 * Riwayat contoh per SKU. Urutan array = kronologis NAIK (paling lama dulu).
 *
 * Contoh, bukan hasil query — app masih pratinjau. Angka HPP-nya mengikuti
 * mesin `hpp.ts` supaya riwayat dan perhitungan tidak saling bertentangan;
 * batch yang sama dengan batch kartunya (B-00 untuk Elodie, B-01 untuk Luna)
 * ditandai "ini" di popup.
 */
export const RIWAYAT_CONTOH: Record<string, EntriRiwayat[]> = {
  'LVU-TOP-17': [
    {
      batch: 'B-03',
      tanggal: '02 Feb 2026',
      pcs: 170,
      hpp: 112300,
      hargaJual: 269520,
      perhitungan: [
        { komponen: 'Kain Pleats', keterangan: 'Bahan utama', biaya: 15300000 },
        { komponen: 'Aksesoris', keterangan: 'Label, karet, dan pelengkap', biaya: 1241000 },
        { komponen: 'Ongkos jahit', keterangan: 'Rp15.000 × 170 pcs', biaya: 2550000 },
      ],
    },
    {
      batch: 'B-02',
      tanggal: '11 Mar 2026',
      pcs: 160,
      hpp: 106400,
      hargaJual: 255360,
      perhitungan: [
        { komponen: 'Kain Pleats', keterangan: 'Bahan utama', biaya: 13500000 },
        { komponen: 'Aksesoris', keterangan: 'Label, karet, dan pelengkap', biaya: 1124000 },
        { komponen: 'Ongkos jahit', keterangan: 'Rp15.000 × 160 pcs', biaya: 2400000 },
      ],
    },
    {
      batch: 'B-01',
      tanggal: '24 Apr 2026',
      pcs: 150,
      hpp: 109120,
      hargaJual: 261888,
      perhitungan: [
        { komponen: 'Kain Pleats', keterangan: 'Bahan utama', biaya: 13000000 },
        { komponen: 'Aksesoris', keterangan: 'Label, karet, dan pelengkap', biaya: 1118000 },
        { komponen: 'Ongkos jahit', keterangan: 'Rp15.000 × 150 pcs', biaya: 2250000 },
      ],
    },
    { batch: 'B-00', tanggal: '26 May 2026', pcs: 145, hpp: 111900.14, hargaJual: 268560.34 },
  ],
  'LVU-PNT-31': [
    {
      batch: 'B-02',
      tanggal: '12 Mar 2026',
      pcs: 50,
      hpp: 129400,
      hargaJual: 310560,
      perhitungan: [
        { komponen: 'Pembelian produk', keterangan: 'Actual IDR', biaya: 6392000 },
        { komponen: 'Ongkos kirim', keterangan: 'Actual IDR', biaya: 78000 },
      ],
    },
    { batch: 'B-01', tanggal: '28 Apr 2026', pcs: 45, hpp: 131950, hargaJual: 316680 },
  ],
};

/** Riwayat untuk satu SKU; `[]` kalau SKU-nya belum punya riwayat. */
export function riwayatUntuk(sku: string): EntriRiwayat[] {
  return RIWAYAT_CONTOH[sku] ?? [];
}

/**
 * Delta % HPP terhadap entri sebelumnya (yang lebih lama).
 *
 * Murni tampilan — bukan hitungan HPP, jadi tinggal di halaman ini. Turun
 * memakai U+2212 (minus sungguhan, bukan hyphen): hyphen di angka terbaca
 * seperti tanda hubung dan sulit dibedakan dari pemisah.
 */
export function formatDelta(sekarang: number, sebelumnya: number): string {
  const persen = ((sekarang - sebelumnya) / sebelumnya) * 100;
  const tanda = persen < 0 ? '−' : '+';
  return `${tanda}${Math.abs(persen).toFixed(1).replace('.', ',')}%`;
}

// Format Rupiah halaman ini datang dari `@/lib/format` (aturan satu sumber
// ada di header berkas itu): `rupiah` untuk tampilan, `rupiahPresisi` untuk
// baris "÷" yang butuh 2 desimal.

/**
 * Perubahan HPP batch ini terhadap snapshot sebelumnya untuk SKU yang sama.
 *
 * Riwayat tersusun kronologis naik. Batch kartu dicari di riwayat; bila
 * batch itu belum tersimpan sebagai snapshot atau merupakan entri pertama,
 * tidak ada pembanding yang jujur, jadi hasilnya `null` dan tabel
 * menampilkan `—`.
 */
function deltaTerbaru(baris: BarisHarga): number | null {
  const riwayat = riwayatUntuk(baris.sku);
  const indeks = riwayat.findIndex((entri) => entri.batch === baris.batch);
  if (indeks <= 0) return null;
  const sebelumnya = riwayat[indeks - 1].hpp;
  return ((riwayat[indeks].hpp - sebelumnya) / sebelumnya) * 100;
}

type KunciUrut = 'produk' | 'hpp' | 'hargaJual' | 'status';
type KolomHarga = 'sumber' | 'pcs' | 'hpp' | 'hargaJual' | 'perubahan' | 'status';

const KOLOM_HARGA: { kunci: KolomHarga; label: string }[] = [
  { kunci: 'sumber', label: 'Sumber' },
  { kunci: 'pcs', label: 'Pcs' },
  { kunci: 'hpp', label: 'HPP / pcs' },
  { kunci: 'hargaJual', label: 'Harga Jual' },
  { kunci: 'perubahan', label: 'Perubahan HPP' },
  { kunci: 'status', label: 'Status' },
];

// ===== Isi popup: perhitungan + riwayat =====

/** Kotak alasan untuk kartu tertahan — menggantikan tabel, bukan tabel kosong. */
function AlasanTertahan({ teks }: { teks: string | null }) {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100">
      <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
      <p>{teks ?? 'HPP belum bisa dihitung.'}</p>
    </div>
  );
}

/** Garis bagi "total ÷ pcs" — 2 desimal, karena HPP-nya memang berdesimal. */
function GarisBagi({ kiri, kanan }: { kiri: string; kanan: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed p-3 text-sm">
      <span className="text-muted-foreground">{kiri}</span>
      <span className="font-medium tabular-nums">{kanan}</span>
    </div>
  );
}

/** Tab "Perhitungan HPP" mode Production: tabel bahan + ongkos jahit. */
function PerhitunganProduction({ kartu, hpp }: { kartu: KartuPdff; hpp: number }) {
  // Mesin yang sama dengan halaman; dihitung ulang di sini bukan untuk
  // mendapat angka berbeda, tapi supaya baris rinciannya ikut tampil —
  // `gerbangHpp()` hanya mengembalikan HPP akhirnya.
  const hasil = hppProduksi(kartu, kartu.detail.ongkosJahit);

  return (
    <div className="space-y-3">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Material</TableHead>
            <TableHead>Varian</TableHead>
            <TableHead>Berlaku</TableHead>
            <TableHead className="text-right">Kebutuhan</TableHead>
            <TableHead className="text-right">Harga FIFO</TableHead>
            <TableHead className="text-right">Biaya</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {hasil.baris.map((b, i) => (
            <TableRow key={`${b.material}-${b.varian}-${i}`}>
              <TableCell>{b.material}</TableCell>
              <TableCell>{b.varian}</TableCell>
              <TableCell>{b.berlaku}</TableCell>
              <TableCell className="text-right tabular-nums">
                {`${b.totalUsage.toLocaleString('id-ID')} ${b.satuan}`}
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {b.harga === null ? 'Belum dicatat' : rupiah(b.harga)}
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {b.biaya === null ? '—' : rupiah(b.biaya)}
              </TableCell>
            </TableRow>
          ))}
          <TableRow className="bg-muted/50 font-medium">
            <TableCell colSpan={5}>Total biaya bahan + ongkos jahit</TableCell>
            <TableCell className="text-right tabular-nums">{rupiah(hasil.totalBiaya)}</TableCell>
          </TableRow>
        </TableBody>
      </Table>
      <GarisBagi
        kiri={`Total biaya ÷ ${hasil.jumlahPcsJadi} pcs jadi`}
        kanan={`${rupiah(hasil.totalBiaya)} ÷ ${hasil.jumlahPcsJadi} = ${rupiahPresisi(hpp)}`}
      />
    </div>
  );
}

/** Tab "Perhitungan HPP" mode White Label: pembelian + ongkos kirim shipment. */
function PerhitunganWhiteLabel({ shipment, hpp }: { shipment: BarisShipmentRingkas; hpp: number }) {
  const total = shipment.actualIdrPaidProduct + shipment.actualIdrPaidLogistic;

  return (
    <div className="space-y-3">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Komponen</TableHead>
            <TableHead>Sumber</TableHead>
            <TableHead className="text-right">Jumlah</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>Pembelian produk (actual IDR)</TableCell>
            <TableCell>{shipment.codeShipment}</TableCell>
            <TableCell className="text-right tabular-nums">
              {rupiah(shipment.actualIdrPaidProduct)}
            </TableCell>
          </TableRow>
          <TableRow>
            <TableCell>Ongkos kirim (actual IDR)</TableCell>
            <TableCell>{shipment.codeShipment}</TableCell>
            <TableCell className="text-right tabular-nums">
              {rupiah(shipment.actualIdrPaidLogistic)}
            </TableCell>
          </TableRow>
          <TableRow className="bg-muted/50 font-medium">
            <TableCell colSpan={2}>Total</TableCell>
            <TableCell className="text-right tabular-nums">{rupiah(total)}</TableCell>
          </TableRow>
        </TableBody>
      </Table>
      <GarisBagi
        kiri={`Total ÷ ${shipment.totalPcs} pcs shipment`}
        kanan={`${rupiah(total)} ÷ ${shipment.totalPcs} = ${rupiahPresisi(hpp)}`}
      />
      <p className="text-xs text-muted-foreground">
        Shipment {shipment.codeShipment} · {shipment.namaSupplier}
      </p>
    </div>
  );
}

/** Perhitungan snapshot batch lama — rincian tersimpan, bukan hitung ulang. */
function PerhitunganSnapshot({ entri }: { entri: EntriRiwayat }) {
  const baris = entri.perhitungan ?? [];
  const total = baris.reduce((jumlah, b) => jumlah + b.biaya, 0);

  if (baris.length === 0) {
    return (
      <p className="rounded-lg border border-dashed p-3 text-center text-sm text-muted-foreground">
        Rincian perhitungan batch ini belum tersimpan.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Komponen</TableHead>
            <TableHead>Keterangan</TableHead>
            <TableHead className="text-right">Biaya</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {baris.map((b) => (
            <TableRow key={b.komponen}>
              <TableCell>{b.komponen}</TableCell>
              <TableCell className="text-muted-foreground">{b.keterangan}</TableCell>
              <TableCell className="text-right tabular-nums">{rupiah(b.biaya)}</TableCell>
            </TableRow>
          ))}
          <TableRow className="bg-muted/50 font-medium">
            <TableCell colSpan={2}>Total biaya</TableCell>
            <TableCell className="text-right tabular-nums">{rupiah(total)}</TableCell>
          </TableRow>
        </TableBody>
      </Table>
      <GarisBagi
        kiri={`Total biaya ÷ ${entri.pcs} pcs`}
        kanan={`${rupiah(total)} ÷ ${entri.pcs} = ${rupiahPresisi(entri.hpp)}`}
      />
    </div>
  );
}

/**
 * Tab "Riwayat HPP": daftar snapshot per SKU, batch kartu ini ditandai "ini".
 * Setiap batch bisa diklik untuk membuka perhitungan HPP-nya di tempat —
 * batch saat ini memakai perhitungan live kartu, batch lama memakai rincian
 * snapshot yang tersimpan.
 */
function DaftarRiwayat({ baris }: { baris: BarisHarga }) {
  const riwayat = riwayatUntuk(baris.sku);
  const [terbuka, setTerbuka] = useState<string | null>(null);
  const shipment =
    baris.sumber === 'White Label' ? barisShipmentUntuk(baris.kartu, BARIS_SHIPMENT_CONTOH).baris : null;

  if (riwayat.length === 0) {
    return (
      <p className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
        Belum ada riwayat HPP untuk SKU ini.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {riwayat.map((e, i) => {
        const ini = e.batch === baris.batch;
        const dibuka = terbuka === e.batch;
        // Delta dibanding entri SEBELUMNYA (yang lebih lama) — urutan array
        // memang kronologis naik. Entri paling tua tidak punya pembanding.
        const sebelumnya = i > 0 ? riwayat[i - 1].hpp : null;
        return (
          <div
            key={`${e.batch}-${e.tanggal}`}
            className={cn(
              'rounded-lg border text-sm',
              ini &&
                'border-emerald-300 bg-emerald-50/80 dark:border-emerald-800 dark:bg-emerald-950/40'
            )}
          >
            <button
              type="button"
              onClick={() => setTerbuka(dibuka ? null : e.batch)}
              aria-expanded={dibuka}
              aria-label={`Lihat perhitungan HPP batch ${e.batch}`}
              className="block w-full rounded-lg p-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <div className="flex items-center gap-2 font-mono font-semibold">
                  {e.batch}
                  {ini && (
                    <Badge className="border-emerald-300 bg-emerald-100 px-1.5 text-[10px] uppercase text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-900 dark:text-emerald-100">
                      ini
                    </Badge>
                  )}
                </div>
                <div className="text-muted-foreground">{e.tanggal}</div>
                <div className="tabular-nums">{e.pcs} pcs</div>
                <div className="ml-auto flex items-center gap-2">
                  {sebelumnya === null ? (
                    <span className="text-muted-foreground">—</span>
                  ) : (
                    <Badge
                      variant={e.hpp > sebelumnya ? 'secondary' : 'default'}
                      className="tabular-nums"
                    >
                      {formatDelta(e.hpp, sebelumnya)}
                    </Badge>
                  )}
                  <ChevronDown
                    className={cn(
                      'h-4 w-4 text-muted-foreground transition-transform duration-200',
                      dibuka && 'rotate-180'
                    )}
                    aria-hidden="true"
                  />
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="min-w-0">
                  <div className="text-[11px] text-muted-foreground">HPP/pcs</div>
                  <div
                    className={cn(
                      'truncate font-medium tabular-nums',
                      ini && 'font-semibold text-emerald-700 dark:text-emerald-300'
                    )}
                  >
                    {rupiah(e.hpp)}
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] text-muted-foreground">Harga jual</div>
                  <div className="truncate font-medium tabular-nums">{rupiah(e.hargaJual)}</div>
                </div>
              </div>
            </button>

            {dibuka && (
              <div className="border-t px-3 py-3">
                <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Perhitungan HPP {e.batch}
                </div>
                {ini && baris.hpp !== null ? (
                  baris.sumber === 'Production' ? (
                    <PerhitunganProduction kartu={baris.kartu} hpp={baris.hpp} />
                  ) : shipment ? (
                    <PerhitunganWhiteLabel shipment={shipment} hpp={baris.hpp} />
                  ) : (
                    <PerhitunganSnapshot entri={e} />
                  )
                ) : (
                  <PerhitunganSnapshot entri={e} />
                )}
              </div>
            )}
          </div>
        );
      })}
      <p className="text-xs text-muted-foreground">
        Klik batch untuk melihat perhitungannya. Riwayat tersimpan begitu kartu melewati tahap
        HPP &amp; Price, jadi angkanya tidak berubah lagi.
      </p>
    </div>
  );
}

/**
 * Isi popup, dipisah dari pembungkus `Dialog` dan DIEKSPOR.
 *
 * Wajib dipisah: `DialogContent` memakai portal, dan portal tidak ter-render
 * di server — tanpa pemisahan ini satu-satunya cara memeriksa isinya adalah
 * membuka manual satu kartu demi satu kartu. Pola yang sama dipakai
 * `IsiPopup` di `PopupKartu.tsx`.
 *
 * `tabAwal` ada karena Radix Tabs hanya me-render tab yang AKTIF saat SSR:
 * tanpa prop ini, isi tab Riwayat tidak pernah muncul di markup dan check-nya
 * hijau tanpa memeriksa apa pun.
 */
export function IsiPopupHarga({
  baris,
  tabAwal = 'perhitungan',
}: {
  baris: BarisHarga;
  tabAwal?: 'perhitungan' | 'riwayat';
}) {
  const hpp = baris.hpp;
  const riwayat = riwayatUntuk(baris.sku);

  // Dua hitungan yang sama dengan halaman, dipanggil dari mesin yang sama —
  // bukan rumus yang ditulis ulang di sini.
  const produksi =
    baris.sumber === 'Production' ? hppProduksi(baris.kartu, baris.kartu.detail.ongkosJahit) : null;
  const shipment =
    baris.sumber === 'White Label' ? barisShipmentUntuk(baris.kartu, BARIS_SHIPMENT_CONTOH).baris : null;

  const totalBiaya = produksi
    ? produksi.totalBiaya
    : shipment
      ? shipment.actualIdrPaidProduct + shipment.actualIdrPaidLogistic
      : null;
  const subTotal = produksi
    ? `÷ ${produksi.jumlahPcsJadi} pcs`
    : shipment
      ? `÷ ${shipment.totalPcs} pcs`
      : null;

  return (
    <div className="flex flex-col">
      <div className="border-b px-6 py-4 pr-12">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-heading text-base font-medium">{baris.produk}</span>
          <Badge variant="outline" className="font-mono">
            {baris.sku}
          </Badge>
          <Badge variant="outline">{baris.sumber}</Badge>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <span>
            Batch <span className="font-medium text-foreground">{baris.batch}</span>
          </span>
          <span>·</span>
          <span>{baris.pcs} pcs</span>
          <span>·</span>
          <span className="flex items-center gap-1.5">
            Status
            <Badge variant={baris.status === 'Terhitung' ? 'default' : 'secondary'}>{baris.status}</Badge>
          </span>
        </div>
      </div>

      <div className="space-y-4 px-6 py-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div
            className={cn(
              'rounded-lg border bg-muted/30 p-3',
              hpp !== null &&
                'border-emerald-300 bg-emerald-50/80 dark:border-emerald-800 dark:bg-emerald-950/40'
            )}
          >
            <div className="text-xs text-muted-foreground">HPP / pcs</div>
            <div
              className={cn(
                'mt-0.5 text-lg font-semibold tabular-nums',
                hpp !== null && 'text-emerald-700 dark:text-emerald-300'
              )}
            >
              {hpp === null ? '—' : rupiah(hpp)}
            </div>
            <div className="text-[11px] text-muted-foreground">
              {baris.sumber === 'Production' ? 'biaya bahan ÷ pcs jadi' : 'beli + kirim ÷ pcs'}
            </div>
          </div>
          <div className="rounded-lg border bg-muted/30 p-3">
            <div className="text-xs text-muted-foreground">Harga Jual</div>
            <div className="mt-0.5 text-lg font-semibold tabular-nums">
              {baris.hargaJual === null ? '—' : rupiah(baris.hargaJual)}
            </div>
            <div className="text-[11px] text-muted-foreground">
              HPP × {String(MARGIN_HARGA_JUAL).replace('.', ',')}
            </div>
          </div>
          <div className="rounded-lg border bg-muted/30 p-3">
            <div className="text-xs text-muted-foreground">Total biaya batch ini</div>
            <div className="mt-0.5 text-lg font-semibold tabular-nums">
              {totalBiaya === null ? '—' : rupiah(totalBiaya)}
            </div>
            {subTotal && <div className="text-[11px] text-muted-foreground">{subTotal}</div>}
          </div>
        </div>

        <Tabs defaultValue={tabAwal}>
          <TabsList>
            <TabsTrigger value="perhitungan">Perhitungan HPP</TabsTrigger>
            <TabsTrigger value="riwayat">Riwayat HPP ({riwayat.length})</TabsTrigger>
          </TabsList>
          <TabsContent value="perhitungan">
            {hpp === null ? (
              <AlasanTertahan teks={baris.keterangan} />
            ) : baris.sumber === 'Production' ? (
              <PerhitunganProduction kartu={baris.kartu} hpp={hpp} />
            ) : shipment ? (
              <PerhitunganWhiteLabel shipment={shipment} hpp={hpp} />
            ) : (
              <AlasanTertahan teks={baris.keterangan} />
            )}
          </TabsContent>
          <TabsContent value="riwayat">
            <DaftarRiwayat baris={baris} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

/**
 * Pembungkus `Dialog` — dipakai halaman.
 *
 * `DialogTitle` WAJIB di dalam `DialogContent` (base-ui: di luar itu melempar
 * "DialogRootContext is missing" — sudah pernah kejadian). Judulnya sr-only
 * karena judul yang terlihat sudah ada di header `IsiPopupHarga`.
 */
export function PopupHarga({
  baris,
  onTutup,
}: {
  baris: BarisHarga | null;
  onTutup: () => void;
}) {
  if (!baris) return null;

  return (
    <Dialog open onOpenChange={(buka) => !buka && onTutup()}>
      <DialogContent className="inset-y-0 right-0 left-auto top-0 h-dvh max-h-none w-full max-w-[800px] translate-x-0 translate-y-0 gap-0 overflow-hidden rounded-none p-0 sm:max-w-[800px]">
        <DialogTitle className="sr-only">Detail HPP {baris.produk}</DialogTitle>
        <div className="overflow-y-auto">
          <IsiPopupHarga baris={baris} />
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function HppHargaJual() {
  // Baris disusun sekali: `susunBaris()` membaca data statis, jadi hasilnya
  // sama di setiap render — dan `useMemo` menjaga referensinya stabil.
  const baris = useMemo(() => susunBaris(), []);
  const [dipilih, setDipilih] = useState<BarisHarga | null>(null);
  const [filterSumber, setFilterSumber] = useState<string[]>([]);
  const [filterStatus, setFilterStatus] = useState<string[]>([]);
  const [kolomTampil, setKolomTampil] = useState<Record<KolomHarga, boolean>>({
    sumber: true,
    pcs: true,
    hpp: true,
    hargaJual: true,
    perubahan: true,
    status: true,
  });
  const [cari, setCari] = useState('');
  const [urut, setUrut] = useState<{ kunci: KunciUrut; arah: 1 | -1 } | null>(null);

  const ringkasan = useMemo(() => {
    const terhitung = baris.filter((r) => r.status === 'Terhitung');
    const tertahan = baris.filter((r) => r.status === 'Tertahan');
    const production = baris.filter((r) => r.sumber === 'Production');
    const whiteLabel = baris.filter((r) => r.sumber === 'White Label');
    return {
      total: baris.length,
      terhitung: terhitung.length,
      tertahan: tertahan.length,
      production: production.length,
      productionTerhitung: production.filter((r) => r.status === 'Terhitung').length,
      whiteLabel: whiteLabel.length,
      whiteLabelTerhitung: whiteLabel.filter((r) => r.status === 'Terhitung').length,
      persenTerhitung: baris.length ? Math.round((terhitung.length / baris.length) * 100) : 0,
      sumberTertahan: [...new Set(tertahan.map((r) => r.sumber))],
    };
  }, [baris]);

  const tampil = useMemo(() => {
    const kata = cari.trim().toLowerCase();
    const hasil = baris.filter((r) => {
      const cocokFilter =
        (filterSumber.length === 0 || filterSumber.includes(r.sumber)) &&
        (filterStatus.length === 0 || filterStatus.includes(r.status));
      const cocokCari =
        !kata ||
        r.produk.toLowerCase().includes(kata) ||
        r.sku.toLowerCase().includes(kata);
      return cocokFilter && cocokCari;
    });

    if (!urut) return hasil;
    return [...hasil].sort((a, b) => {
      const nilaiA = a[urut.kunci];
      const nilaiB = b[urut.kunci];
      if (nilaiA === null && nilaiB === null) return 0;
      if (nilaiA === null) return 1;
      if (nilaiB === null) return -1;
      const banding =
        typeof nilaiA === 'number' && typeof nilaiB === 'number'
          ? nilaiA - nilaiB
          : String(nilaiA).localeCompare(String(nilaiB), 'id');
      return banding * urut.arah;
    });
  }, [baris, cari, filterSumber, filterStatus, urut]);

  const jumlahFilterAktif = filterSumber.length + filterStatus.length;
  const hanyaTertahan = filterStatus.length === 1 && filterStatus[0] === 'Tertahan';
  const jumlahKolomTampil = KOLOM_HARGA.filter((k) => kolomTampil[k.kunci]).length;

  const toggleFilter = (dimensi: 'sumber' | 'status', nilai: string) => {
    const ubah = (sebelumnya: string[]) =>
      sebelumnya.includes(nilai)
        ? sebelumnya.filter((v) => v !== nilai)
        : [...sebelumnya, nilai];
    if (dimensi === 'sumber') setFilterSumber(ubah);
    else setFilterStatus(ubah);
  };

  const ubahUrut = (kunci: KunciUrut) => {
    setUrut((sebelumnya) =>
      sebelumnya?.kunci === kunci
        ? { kunci, arah: sebelumnya.arah === 1 ? -1 : 1 }
        : { kunci, arah: 1 }
    );
  };

  const exportCsv = () => {
    // Export mengikuti kolom yang sedang tampil, sama seperti tabelnya.
    const kolomExport: { label: string; nilai: (r: BarisHarga) => string | number }[] = [
      { label: 'Produk', nilai: (r) => r.produk },
      { label: 'SKU Produk', nilai: (r) => r.sku },
      { label: 'Batch', nilai: (r) => r.batch },
      ...(kolomTampil.sumber ? [{ label: 'Sumber', nilai: (r: BarisHarga) => r.sumber }] : []),
      ...(kolomTampil.pcs ? [{ label: 'Pcs', nilai: (r: BarisHarga) => r.pcs }] : []),
      ...(kolomTampil.hpp ? [{ label: 'HPP / pcs', nilai: (r: BarisHarga) => r.hpp ?? '' }] : []),
      ...(kolomTampil.hargaJual
        ? [{ label: 'Harga Jual', nilai: (r: BarisHarga) => r.hargaJual ?? '' }]
        : []),
      ...(kolomTampil.perubahan
        ? [
            {
              label: 'Perubahan HPP',
              nilai: (r: BarisHarga) => {
                const delta = deltaTerbaru(r);
                return delta === null ? '' : `${delta.toFixed(1).replace('.', ',')}%`;
              },
            },
          ]
        : []),
      ...(kolomTampil.status ? [{ label: 'Status', nilai: (r: BarisHarga) => r.status }] : []),
    ];
    const kepala = kolomExport.map((k) => k.label);
    const isi = tampil.map((r) =>
      kolomExport
        .map((k) => `"${String(k.nilai(r)).replaceAll('"', '""')}"`)
        .join(',')
    );
    const blob = new Blob(['\ufeff' + [kepala.join(','), ...isi].join('\r\n')], {
      type: 'text/csv;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const tautan = document.createElement('a');
    tautan.href = url;
    tautan.download = 'hpp-harga-jual.csv';
    tautan.click();
    URL.revokeObjectURL(url);
  };

  const tombolUrut = (label: string, kunci: KunciUrut) => (
    <button
      type="button"
      onClick={() => ubahUrut(kunci)}
      className="inline-flex items-center gap-1 font-medium hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      aria-label={`Urutkan berdasarkan ${label}`}
    >
      {label}
      <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
    </button>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">HPP &amp; Harga Jual</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Pantau HPP per batch, harga jual, dan kartu yang masih tertahan.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100">
          <TriangleAlert className="h-3.5 w-3.5" aria-hidden="true" />
          Pratinjau tampilan — data contoh, belum terhubung ke database
        </span>
      </div>

      <section
        aria-label="Ringkasan HPP"
        className="grid gap-px overflow-hidden rounded-xl border bg-border md:grid-cols-3 lg:grid-cols-[minmax(300px,1.35fr)_repeat(3,minmax(150px,0.65fr))]"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 bg-amber-50/80 p-4 dark:bg-amber-950/30 md:col-span-3 lg:col-span-1">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-200">
              Perlu ditindaklanjuti
            </div>
            <div className="mt-1 text-3xl font-bold tracking-tight">
              {ringkasan.tertahan}{' '}
              <span className="text-sm font-semibold text-muted-foreground">kartu tertahan</span>
            </div>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">
              {ringkasan.sumberTertahan.length === 1
                ? `Semuanya ${ringkasan.sumberTertahan[0]} dan belum punya data pembelian serta ongkos kirim.`
                : 'Data pembelian dan ongkos kirimnya belum lengkap.'}
            </p>
          </div>
          <Button
            type="button"
            onClick={() => setFilterStatus(hanyaTertahan ? [] : ['Tertahan'])}
            disabled={ringkasan.tertahan === 0}
          >
            {hanyaTertahan ? 'Lihat semua' : 'Lihat tertahan'}
          </Button>
        </div>

        <div className="bg-card p-4">
          <div className="text-xs font-medium text-muted-foreground">Sudah terhitung</div>
          <div className="mt-1 text-2xl font-bold tracking-tight tabular-nums">
            {ringkasan.terhitung} dari {ringkasan.total}
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
            <div className="h-full rounded-full bg-primary" style={{ width: `${ringkasan.persenTerhitung}%` }} />
          </div>
          <div className="mt-1 text-xs text-muted-foreground">{ringkasan.persenTerhitung}% kartu punya HPP</div>
        </div>

        <div className="bg-card p-4">
          <div className="text-xs font-medium text-muted-foreground">Production</div>
          <div className="mt-1 text-2xl font-bold tracking-tight tabular-nums">{ringkasan.production} kartu</div>
          <div className="mt-1 text-xs text-muted-foreground">
            {ringkasan.productionTerhitung === ringkasan.production
              ? 'Semuanya sudah terhitung'
              : `${ringkasan.productionTerhitung} sudah terhitung`}
          </div>
        </div>

        <div className="bg-card p-4">
          <div className="text-xs font-medium text-muted-foreground">White Label</div>
          <div className="mt-1 text-2xl font-bold tracking-tight tabular-nums">
            {ringkasan.whiteLabelTerhitung} dari {ringkasan.whiteLabel}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">Sudah terhitung</div>
        </div>
      </section>

      <section aria-label="Tabel HPP dan harga jual" className="overflow-hidden rounded-xl border bg-card">
        <div className="flex flex-wrap items-center gap-2 border-b p-3">
          <div className="relative w-full max-w-xs">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              value={cari}
              onChange={(e) => setCari(e.target.value)}
              placeholder="Cari produk atau SKU…"
              aria-label="Cari produk atau SKU"
              className="h-9 pl-9"
            />
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button type="button" variant="outline" size="sm" className="h-9 gap-2">
                  <Filter className="h-4 w-4" aria-hidden="true" />
                  Filter
                  {jumlahFilterAktif > 0 && (
                    <Badge className="h-5 min-w-5 px-1 tabular-nums">{jumlahFilterAktif}</Badge>
                  )}
                </Button>
              }
            />
            <DropdownMenuContent align="start" className="w-52">
              <DropdownMenuGroup>
                <DropdownMenuLabel className="text-xs text-muted-foreground">
                  Saring daftar
                </DropdownMenuLabel>
              </DropdownMenuGroup>
              {(
                [
                  { dimensi: 'sumber', label: 'Sumber', pilihan: ['Production', 'White Label'], aktif: filterSumber },
                  { dimensi: 'status', label: 'Status', pilihan: ['Terhitung', 'Tertahan'], aktif: filterStatus },
                ] as const
              ).map((grup) => (
                <DropdownMenuSub key={grup.dimensi}>
                  <DropdownMenuSubTrigger>
                    {grup.label}
                    {grup.aktif.length > 0 && (
                      <span className="ml-auto text-xs text-muted-foreground tabular-nums">
                        {grup.aktif.length}
                      </span>
                    )}
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent>
                    {grup.pilihan.map((pilihan) => (
                      <DropdownMenuCheckboxItem
                        key={pilihan}
                        checked={grup.aktif.includes(pilihan)}
                        onCheckedChange={() => toggleFilter(grup.dimensi, pilihan)}
                      >
                        {pilihan}
                      </DropdownMenuCheckboxItem>
                    ))}
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
              ))}
              {jumlahFilterAktif > 0 && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                    <DropdownMenuItem
                      onClick={() => {
                        setFilterSumber([]);
                        setFilterStatus([]);
                      }}
                      className="justify-center font-medium"
                    >
                      <ListFilter className="h-4 w-4" aria-hidden="true" />
                      Bersihkan semua filter
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button type="button" variant="outline" size="sm" className="h-9">
                  Kolom
                </Button>
              }
            />
            <DropdownMenuContent align="start" className="w-52">
              <DropdownMenuGroup>
                <DropdownMenuLabel className="text-xs text-muted-foreground">
                  Kolom tampil
                </DropdownMenuLabel>
              </DropdownMenuGroup>
              {KOLOM_HARGA.map((kolom) => (
                <DropdownMenuCheckboxItem
                  key={kolom.kunci}
                  checked={kolomTampil[kolom.kunci]}
                  onCheckedChange={(checked) =>
                    setKolomTampil((sebelumnya) => ({
                      ...sebelumnya,
                      [kolom.kunci]: checked === true,
                    }))
                  }
                >
                  {kolom.label}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <Button type="button" variant="outline" size="sm" className="h-9" onClick={exportCsv}>
            <Download aria-hidden="true" />
            Export
          </Button>
        </div>

        <div className="max-h-[calc(100vh-360px)] min-h-80 overflow-auto">
          <Table style={{ minWidth: 360 + jumlahKolomTampil * 130 }}>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="sticky top-0 z-10 bg-card px-4">{tombolUrut('Produk', 'produk')}</TableHead>
                {kolomTampil.sumber && (
                  <TableHead className="sticky top-0 z-10 bg-card px-4">Sumber</TableHead>
                )}
                {kolomTampil.pcs && (
                  <TableHead className="sticky top-0 z-10 bg-card px-4 text-right">Pcs</TableHead>
                )}
                {kolomTampil.hpp && (
                  <TableHead className="sticky top-0 z-10 bg-card px-4 text-right">{tombolUrut('HPP / pcs', 'hpp')}</TableHead>
                )}
                {kolomTampil.hargaJual && (
                  <TableHead className="sticky top-0 z-10 bg-card px-4 text-right">{tombolUrut('Harga Jual', 'hargaJual')}</TableHead>
                )}
                {kolomTampil.perubahan && (
                  <TableHead className="sticky top-0 z-10 bg-card px-4 text-right">Perubahan HPP</TableHead>
                )}
                {kolomTampil.status && (
                  <TableHead className="sticky top-0 z-10 bg-card px-4">{tombolUrut('Status', 'status')}</TableHead>
                )}
                <TableHead className="sticky top-0 z-10 bg-card px-2" aria-label="Detail" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {tampil.map((r) => {
              const delta = deltaTerbaru(r);
              return (
                <TableRow key={r.id} onClick={() => setDipilih(r)} className="cursor-pointer">
                  <TableCell className="px-4 py-3 whitespace-normal">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDipilih(r);
                      }}
                      aria-label={`Buka detail HPP ${r.produk}`}
                      className="block text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span className="block font-medium text-foreground">{r.produk}</span>
                      <span className="mt-0.5 block font-mono text-xs text-muted-foreground">
                        {r.sku} · Batch {r.batch}
                      </span>
                    </button>
                    {r.status === 'Tertahan' && r.keterangan && (
                      <div className="mt-1 max-w-sm text-xs text-amber-700 dark:text-amber-300">
                        {r.keterangan}
                      </div>
                    )}
                  </TableCell>
                  {kolomTampil.sumber && (
                    <TableCell className="px-4 py-3">
                      <Badge variant="outline">{r.sumber}</Badge>
                    </TableCell>
                  )}
                {kolomTampil.pcs && (
                      <TableCell className="px-4 py-3 text-right tabular-nums">{r.pcs.toLocaleString('id-ID')}</TableCell>
                    )}
                    {kolomTampil.hpp && (
                      <TableCell className={cn('px-4 py-3 text-right font-medium tabular-nums', r.hpp === null && 'text-muted-foreground')}>
                        {r.hpp === null ? '—' : rupiah(r.hpp)}
                      </TableCell>
                    )}
                    {kolomTampil.hargaJual && (
                      <TableCell className={cn('px-4 py-3 text-right font-medium tabular-nums', r.hargaJual === null && 'text-muted-foreground')}>
                        {r.hargaJual === null ? '—' : rupiah(r.hargaJual)}
                      </TableCell>
                    )}
                    {kolomTampil.perubahan && (
                      <TableCell className="px-4 py-3 text-right">
                        {delta === null ? (
                          <span className="text-muted-foreground" title="Belum ada riwayat pembanding">—</span>
                        ) : (
                          <Badge
                            variant="outline"
                            className={cn(
                              'tabular-nums',
                              delta >= 0
                                ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200'
                                : 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
                            )}
                          >
                            {delta >= 0 ? '+' : '−'}
                            {Math.abs(delta).toFixed(1).replace('.', ',')}%
                          </Badge>
                        )}
                      </TableCell>
                    )}
                    {kolomTampil.status && (
                      <TableCell className="px-4 py-3">
                        <Badge
                          variant="outline"
                          className={cn(
                            r.status === 'Terhitung'
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
                              : 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200'
                          )}
                        >
                          {r.status}
                        </Badge>
                      </TableCell>
                    )}
                  <TableCell className="px-2 py-3 text-muted-foreground">
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </TableCell>
                </TableRow>
                );
              })}
              {tampil.length === 0 && (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={2 + jumlahKolomTampil} className="px-4 py-12 text-center whitespace-normal">
                    <div className="font-medium">Tidak ada hasil</div>
                    <div className="mt-1 text-sm text-muted-foreground">
                      Coba ubah kata pencariannya.
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        <div className="flex flex-wrap justify-between gap-2 border-t px-4 py-3 text-xs text-muted-foreground">
          <span>Menampilkan {tampil.length} dari {baris.length} kartu</span>
          <span>Klik baris untuk melihat perhitungan dan riwayat</span>
        </div>
      </section>

      <PopupHarga baris={dipilih} onTutup={() => setDipilih(null)} />
    </div>
  );
}
