"use client"

import Image from 'next/image';

export function Footer() {
  return (
    <footer className="border-t bg-muted/30 px-4 py-3">
      <div className="flex flex-col items-center justify-between gap-2 sm:flex-row">
        <div className="flex items-center gap-2">
          <Image
            src="/logo-rumah-bumn.png"
            alt="Rumah BUMN"
            width={20}
            height={20}
            className="h-5 w-5 object-contain"
          />
          <span className="text-xs text-muted-foreground">
            Sistem Absensi Digital - Rumah BUMN Makassar
          </span>
        </div>
        <p className="text-xs text-muted-foreground">
          &copy; {new Date().getFullYear()} Rumah BUMN Makassar. Developed by{' '}
          <a
            href="https://github.com/riswanramadhan"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-primary hover:underline"
          >
            riswanramadhan
          </a>
        </p>
      </div>
    </footer>
  );
}
