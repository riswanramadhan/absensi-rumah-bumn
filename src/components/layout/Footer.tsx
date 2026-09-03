"use client"

import Image from 'next/image';

export function Footer() {
  return (
    <footer className="mt-8 border-t border-slate-200/70 px-1 py-5 sm:mt-10 sm:px-2 lg:mt-12">
      <div className="flex flex-col items-center justify-center gap-2.5 text-center sm:flex-row sm:justify-between sm:text-left">
        <div className="flex max-w-full min-w-0 items-center justify-center gap-2">
          <Image
            src="/logo-rumah-bumn.png"
            alt=""
            width={20}
            height={20}
            className="h-5 w-5 object-contain"
          />
          <span className="min-w-0 text-[11px] leading-relaxed text-slate-500 sm:text-xs">
            Sistem Absensi Digital · Rumah BUMN Makassar
          </span>
        </div>
        <p className="text-[11px] leading-relaxed text-slate-500 sm:text-xs">
          &copy; {new Date().getFullYear()} · Powered by{' '}
          <a
            href="https://www.dekatlokal.com"
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-blue-600 decoration-2 underline-offset-4 hover:text-blue-700 hover:underline focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            aria-label="Kunjungi website DekatLokal"
          >
            DekatLokal
          </a>
        </p>
      </div>
    </footer>
  );
}
