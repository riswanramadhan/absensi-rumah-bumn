"use client"

import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LogIn, LogOut } from 'lucide-react';

export default function AbsensiPage() {
  const router = useRouter();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Absensi</h1>
      <p className="text-muted-foreground">Pilih jenis absensi yang ingin dilakukan</p>

      <div className="grid gap-6 sm:grid-cols-2">
        <Card className="cursor-pointer transition-all hover:shadow-lg hover:border-primary" onClick={() => router.push('/absensi/check-in')}>
          <CardHeader>
            <div className="mx-auto rounded-full bg-green-100 p-4">
              <LogIn className="h-10 w-10 text-green-600" />
            </div>
          </CardHeader>
          <CardContent className="text-center">
            <CardTitle className="mb-2">Absensi Masuk</CardTitle>
            <p className="text-sm text-muted-foreground mb-4">
              Lakukan absensi masuk dengan verifikasi lokasi dan foto
            </p>
            <Button className="w-full">Mulai Check-in</Button>
          </CardContent>
        </Card>

        <Card className="cursor-pointer transition-all hover:shadow-lg hover:border-secondary" onClick={() => router.push('/absensi/check-out')}>
          <CardHeader>
            <div className="mx-auto rounded-full bg-blue-100 p-4">
              <LogOut className="h-10 w-10 text-blue-600" />
            </div>
          </CardHeader>
          <CardContent className="text-center">
            <CardTitle className="mb-2">Absensi Keluar</CardTitle>
            <p className="text-sm text-muted-foreground mb-4">
              Lakukan absensi keluar dengan verifikasi lokasi dan foto
            </p>
            <Button variant="secondary" className="w-full">Mulai Check-out</Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
