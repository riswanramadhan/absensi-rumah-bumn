import { Suspense } from 'react';
import PesertaList from '@/components/peserta/PesertaList';
import { Skeleton } from '@/components/ui/skeleton';

export const metadata = {
  title: 'Daftar Peserta Magang | Rumah BUMN',
  description: 'Daftar peserta magang aktif di Rumah BUMN',
};

export default function PesertaPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Daftar Peserta Magang</h1>
        <p className="text-muted-foreground">
          Kenali rekan-rekan sesama peserta magang di Rumah BUMN.
        </p>
      </div>

      <Suspense fallback={<PesertaListSkeleton />}>
        <PesertaList />
      </Suspense>
    </div>
  );
}

function PesertaListSkeleton() {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="flex flex-col space-y-3">
          <Skeleton className="h-[250px] w-full rounded-xl" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-[250px]" />
            <Skeleton className="h-4 w-[200px]" />
          </div>
        </div>
      ))}
    </div>
  );
}
