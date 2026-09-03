import Image from 'next/image';

export default function OfflinePage() {
  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-slate-50 px-6 py-12">
      <section className="w-full max-w-sm rounded-[28px] border border-white bg-white/90 p-7 text-center shadow-[0_24px_70px_rgba(15,23,42,0.12)]">
        <Image
          src="/logo-rumah-bumn.png"
          alt="Rumah BUMN Makassar"
          width={58}
          height={58}
          className="mx-auto h-[58px] w-[58px] object-contain"
        />
        <div className="mx-auto my-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-xl text-slate-500" aria-hidden="true">
          ⌁
        </div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Anda sedang offline</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Sambungkan kembali internet untuk memverifikasi lokasi, membuka kamera, dan mengirim absensi.
        </p>
        <a
          href="/dashboard"
          className="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-2xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 hover:bg-blue-700"
        >
          Coba lagi
        </a>
      </section>
    </main>
  );
}
