import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

interface MasterDataStateProps {
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  children: ReactNode;
}

/**
 * State async bersama tujuh tabel Master Data.
 *
 * Loading berbentuk skeleton tabel, error bisa dicoba lagi, dan tidak ada
 * data contoh yang menyelinap saat sumber database gagal.
 */
export default function MasterDataState({
  loading,
  error,
  onRetry,
  children,
}: MasterDataStateProps) {
  if (loading) {
    return (
      <div role="status" aria-label="Memuat data" className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-9 w-64 max-w-full" />
          <Skeleton className="h-9 w-24" />
          <Skeleton className="h-9 w-24" />
        </div>
        <div className="space-y-2 rounded-md border p-3">
          {Array.from({ length: 8 }, (_, index) => (
            <Skeleton key={index} className="h-9 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="status"
        className="flex flex-col items-start gap-3 rounded-md border bg-muted/40 px-4 py-6"
      >
        <p className="text-sm text-muted-foreground">
          Data belum bisa dimuat. Cek koneksi ke server, lalu coba lagi.
        </p>
        <Button type="button" variant="outline" size="sm" onClick={onRetry}>
          Coba lagi
        </Button>
      </div>
    );
  }

  return <>{children}</>;
}
