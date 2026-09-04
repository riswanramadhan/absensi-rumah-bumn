"use client"

import Link from 'next/link';
import { useCallback, useMemo } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  Camera,
  ClipboardList,
  FileText,
  History,
  LayoutDashboard,
  Menu as MenuIcon,
  ShieldCheck,
  Users,
  type LucideIcon,
} from 'lucide-react';

import { useAttendance } from '@/hooks/useAttendance';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

export interface MobileBottomNavigationProps {
  onMenuClick?: () => void;
  menuOpen?: boolean;
}

interface DockLinkProps {
  href: string;
  icon: LucideIcon;
  label: string;
  pathname: string;
}

function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function DockLink({ href, icon: Icon, label, pathname }: DockLinkProps) {
  const active = isActivePath(pathname, href);

  return (
    <Link
      href={href}
      aria-label={label}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'mobile-app-dock__item group flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-2xl px-1 py-2 text-[10px] font-semibold leading-none transition-[color,transform,background-color] duration-200 active:scale-95',
        active
          ? 'mobile-app-dock__item--active bg-blue-50 text-blue-600'
          : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900',
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn(
          'h-5 w-5 transition-transform duration-200 group-active:scale-90',
          active && 'stroke-[2.5]',
        )}
      />
      <span className="max-w-full truncate">{label}</span>
    </Link>
  );
}

export function MobileBottomNavigation({
  onMenuClick,
  menuOpen = false,
}: MobileBottomNavigationProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { profile } = useAuth();
  const isPimpinan = profile?.role === 'pimpinan_sistem';
  const { todayAttendance, loading: attendanceLoading } = useAttendance(
    isPimpinan ? undefined : profile?.id,
  );

  const attendanceHref = useMemo(() => {
    if (isPimpinan || attendanceLoading) {
      return '/absensi';
    }

    if (todayAttendance?.status && ['izin', 'sakit', 'tanpa_keterangan'].includes(todayAttendance.status)) {
      return '/absensi';
    }

    if (!todayAttendance?.check_in_time) {
      return '/absensi/check-in';
    }

    if (!todayAttendance.check_out_time) {
      return '/absensi/check-out';
    }

    return '/absensi';
  }, [attendanceLoading, isPimpinan, todayAttendance]);

  const attendanceLabel = useMemo(() => {
    if (isPimpinan || attendanceLoading) {
      return 'Buka halaman absensi';
    }

    if (todayAttendance?.status && ['izin', 'sakit', 'tanpa_keterangan'].includes(todayAttendance.status)) {
      return 'Lihat status absensi hari ini';
    }

    if (!todayAttendance?.check_in_time) {
      return 'Mulai absensi masuk';
    }

    if (!todayAttendance.check_out_time) {
      return 'Mulai absensi keluar';
    }

    return 'Lihat status absensi hari ini';
  }, [attendanceLoading, isPimpinan, todayAttendance]);

  const primaryHref = isPimpinan ? '/admin/approval' : attendanceHref;
  const primaryLabel = isPimpinan ? 'Approval' : 'Absensi';
  const primaryAriaLabel = isPimpinan ? 'Buka approval izin' : attendanceLabel;
  const PrimaryIcon = isPimpinan ? ShieldCheck : Camera;

  const primaryPending = !isPimpinan && attendanceLoading;

  const handlePrimaryClick = useCallback(() => {
    if (primaryPending) return;
    router.push(primaryHref);
  }, [primaryHref, primaryPending, router]);

  const handleMenuClick = useCallback(() => {
    if (typeof onMenuClick === 'function') {
      onMenuClick();
    }
  }, [onMenuClick]);

  const primaryActive = isActivePath(pathname, isPimpinan ? '/admin/approval' : '/absensi');
  const menuActive = menuOpen
    || pathname.startsWith('/admin')
    || pathname.startsWith('/peserta')
    || pathname.startsWith('/profile');

  // Focused camera flows need the full viewport and must not be interrupted by navigation.
  if (pathname === '/absensi/check-in' || pathname === '/absensi/check-out') {
    return null;
  }

  return (
    <nav
      aria-label="Navigasi utama aplikasi"
      className="mobile-app-dock pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-50 mx-auto w-[calc(100%-1.5rem)] max-w-md lg:hidden"
    >
      <div className="mobile-app-dock__surface pointer-events-auto grid grid-cols-5 items-end rounded-[1.75rem] border border-white/70 bg-white/90 px-2 pb-1.5 pt-2 shadow-[0_18px_55px_-20px_rgba(15,23,42,0.5)] ring-1 ring-slate-900/5 backdrop-blur-2xl supports-[backdrop-filter]:bg-white/78">
        <DockLink
          href="/dashboard"
          icon={LayoutDashboard}
          label="Dashboard"
          pathname={pathname}
        />
        {isPimpinan ? (
          <DockLink href="/peserta" icon={Users} label="Peserta" pathname={pathname} />
        ) : (
          <DockLink href="/riwayat" icon={History} label="Riwayat" pathname={pathname} />
        )}

        <div className="attendance-orb relative flex min-h-14 flex-col items-center justify-end pb-2">
          <button
            type="button"
            onClick={handlePrimaryClick}
            disabled={primaryPending}
            aria-label={primaryAriaLabel}
            aria-current={primaryActive ? 'page' : undefined}
            className={cn(
              'attendance-orb__button group absolute -top-10 isolate flex h-[4.5rem] w-[4.5rem] items-center justify-center rounded-full border-[5px] border-white bg-gradient-to-br from-sky-400 via-blue-600 to-indigo-700 text-white shadow-[0_17px_34px_-10px_rgba(37,99,235,0.8),inset_0_2px_2px_rgba(255,255,255,0.55),inset_0_-8px_16px_rgba(30,64,175,0.38)] ring-1 ring-blue-950/10 transition-[transform,filter,box-shadow] duration-200 hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0 active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-300/70',
              primaryActive && 'attendance-orb__button--active ring-4 ring-blue-200/80',
              primaryPending && 'cursor-wait opacity-70',
            )}
          >
            <span
              aria-hidden="true"
              className="attendance-orb__highlight absolute inset-[7px] -z-10 rounded-full bg-gradient-to-b from-white/25 to-transparent"
            />
            <span
              aria-hidden="true"
              className="attendance-orb__halo absolute -inset-3 -z-20 rounded-full bg-blue-500/20 blur-md"
            />
            <PrimaryIcon
              aria-hidden="true"
              className="attendance-orb__icon h-7 w-7 drop-shadow-[0_2px_2px_rgba(15,23,42,0.3)] transition-transform duration-200 group-active:scale-90"
            />
          </button>
          <span className={cn(
            'attendance-orb__label text-[10px] font-bold leading-none',
            primaryActive ? 'text-blue-600' : 'text-slate-600',
          )}>
            {primaryLabel}
          </span>
        </div>

        {isPimpinan ? (
          <DockLink href="/admin/rekap" icon={ClipboardList} label="Rekap" pathname={pathname} />
        ) : (
          <DockLink href="/izin" icon={FileText} label="Izin" pathname={pathname} />
        )}

        <button
          type="button"
          onClick={handleMenuClick}
          aria-label="Buka semua menu"
          aria-controls="app-navigation-drawer"
          aria-expanded={menuOpen}
          className={cn(
            'mobile-app-dock__item group flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-2xl px-1 py-2 text-[10px] font-semibold leading-none transition-[color,transform,background-color] duration-200 active:scale-95',
            menuActive
              ? 'mobile-app-dock__item--active bg-blue-50 text-blue-600'
              : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900',
          )}
        >
          <MenuIcon
            aria-hidden="true"
            className={cn('h-5 w-5 transition-transform duration-200 group-active:scale-90', menuActive && 'stroke-[2.5]')}
          />
          <span>Menu</span>
        </button>
      </div>
    </nav>
  );
}
