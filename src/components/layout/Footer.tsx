"use client"

import Image from 'next/image';

export function Footer() {
  return (
    <footer className="border-t bg-muted/30 px-5 py-4 sm:px-6">
      <div className="flex flex-col items-center justify-center gap-2 text-center sm:flex-row sm:justify-between sm:text-left">
        <div className="flex items-center gap-2">
          <Image
            src="/logo-rumah-bumn.png"
            alt="Rumah BUMN"
            width={20}
            height={20}
            className="h-5 w-5 object-contain"
          />
          <span className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
            Sistem Absensi Digital - Rumah BUMN Makassar
          </span>
        </div>
        <p className="text-[11px] leading-relaxed text-muted-foreground sm:text-xs">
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
