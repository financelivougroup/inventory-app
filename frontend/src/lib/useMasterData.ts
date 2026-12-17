import { useCallback, useEffect, useState } from 'react';
import { apiJson } from './api';
import { muatKartu } from './fulfillmentApi';
import {
  petakanMasterData,
  type HasilMasterData,
  type KartuMasterData,
  type SumberMasterApi,
} from './masterData';
import type { ProdukApi } from './registerProduk';

export interface PilihanSumberMasterData {
  register?: boolean;
  production?: boolean;
  whitelabel?: boolean;
  master?: boolean;
}

const MASTER_KOSONG: SumberMasterApi = {
  materials: [],
  transactions: [],
  batches: [],
  shipments: [],
};

async function muatKartuMaster(sumber: 'production' | 'whitelabel'): Promise<KartuMasterData[]> {
  const hasil = await muatKartu(sumber);
  if (hasil.tabelBelumAda) {
    throw new Error('Tabel fulfillment belum tersedia di database.');
  }
  return hasil.kartu.map((kartu) => ({
    kartu,
    simpanan: hasil.simpanan[kartu.id] ?? {
      cuttingPcs: {},
      kedatangan: [],
      riwayatKembalikan: [],
      disetujuiCutting: false,
      sudahLewat: [],
      temuanTertutup: [],
    },
  }));
}

/**
 * Muat hanya sumber yang dibutuhkan halaman ini.
 *
 * Tidak ada fallback data contoh: satu sumber gagal berarti halaman menampilkan
 * error yang bisa dicoba lagi. Menampilkan contoh saat database gagal justru
 * membuat tambahan Register/Progress terlihat hilang tanpa penjelasan.
 */
export function useMasterData(pilihan: PilihanSumberMasterData) {
  const { register, production, whitelabel, master } = pilihan;
  const [data, setData] = useState<HasilMasterData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [versi, setVersi] = useState(0);

  useEffect(() => {
    let aktif = true;

    Promise.all([
      register
        ? apiJson<{ ok: true; data: ProdukApi[] }>('/api/register-produk/products/register').then(
            (hasil) => hasil.data,
          )
        : Promise.resolve([] as ProdukApi[]),
      production ? muatKartuMaster('production') : Promise.resolve([] as KartuMasterData[]),
      whitelabel ? muatKartuMaster('whitelabel') : Promise.resolve([] as KartuMasterData[]),
      master
        ? apiJson<{ ok: true; data: SumberMasterApi }>('/api/master-data').then((hasil) => hasil.data)
        : Promise.resolve(MASTER_KOSONG),
    ])
      .then(([registerRows, productionRows, whitelabelRows, masterRows]) => {
        if (!aktif) return;
        setData(
          petakanMasterData({
            register: registerRows,
            production: productionRows,
            whitelabel: whitelabelRows,
            master: masterRows,
          }),
        );
        setError(null);
      })
      .catch((err: unknown) => {
        if (!aktif) return;
        setError(err instanceof Error ? err.message : 'Data belum bisa dimuat.');
      })
      .finally(() => {
        if (!aktif) return;
        setLoading(false);
        setRefreshing(false);
      });

    return () => {
      aktif = false;
    };
  }, [versi, register, production, whitelabel, master]);

  const refresh = useCallback(() => {
    setError(null);
    if (data) setRefreshing(true);
    else setLoading(true);
    setVersi((nilai) => nilai + 1);
  }, [data]);

  return { data, loading, refreshing, error, refresh };
}
