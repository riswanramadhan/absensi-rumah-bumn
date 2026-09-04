"use client"

import Link from 'next/link';
import { useMemo } from 'react';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { useAttendance } from '@/hooks/useAttendance';
import Image from 'next/image';
import {
  LayoutDashboard,
  Clock,
  CalendarDays,
  History,
  FileText,
  UserCircle,
  Users,
  CheckSquare,
  BarChart3,
  ClipboardList,
  X,
  Shield,
  Send,
  Crown,
  GraduationCap,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles?: string[];
}

const navItems: NavItem[] = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/peserta', label: 'Daftar Peserta', icon: Users },
  { href: '/absensi', label: 'Absensi', icon: Clock, roles: ['peserta_magang', 'administrator_sistem'] },
  { href: '/riwayat', label: 'Riwayat Absensi', icon: History, roles: ['peserta_magang', 'administrator_sistem'] },
  { href: '/izin', label: 'Izin / Sakit', icon: FileText, roles: ['peserta_magang', 'administrator_sistem'] },
  { href: '/profile', label: 'Profil', icon: UserCircle },
];

const adminItems: NavItem[] = [
  { href: '/admin/verifikasi', label: 'Verifikasi Absensi', icon: CheckSquare, roles: ['administrator_sistem', 'pimpinan_sistem'] },
  { href: '/admin/rekap', label: 'Rekap Data', icon: ClipboardList, roles: ['administrator_sistem', 'pimpinan_sistem'] },
  { href: '/admin/holidays', label: 'Hari Libur', icon: CalendarDays, roles: ['administrator_sistem', 'pimpinan_sistem'] },
  { href: '/admin/izin', label: 'Kelola Izin', icon: Send, roles: ['administrator_sistem'] },
  { href: '/admin/approval', label: 'Approval Izin', icon: Shield, roles: ['pimpinan_sistem'] },
  { href: '/admin/users', label: 'Kelola Pengguna', icon: Users, roles: ['pimpinan_sistem'] },
  { href: '/admin/analytics', label: 'Analytics', icon: BarChart3, roles: ['administrator_sistem', 'pimpinan_sistem'] },
];

export function Sidebar({ open, onClose }: SidebarProps) {
  const pathname = usePathname();
  const { profile } = useAuth();
  const role = profile?.role || 'peserta_magang';
  const { todayAttendance, loading: attendanceLoading } = useAttendance(
    role === 'pimpinan_sistem' ? undefined : profile?.id,
  );

  const attendanceHref = useMemo(() => {
    if (attendanceLoading) return '/absensi';
    if (todayAttendance?.status && ['izin', 'sakit', 'tanpa_keterangan'].includes(todayAttendance.status)) {
      return '/absensi';
    }
    if (!todayAttendance?.check_in_time) return '/absensi/check-in';
    if (!todayAttendance.check_out_time) return '/absensi/check-out';
    return '/absensi';
  }, [attendanceLoading, todayAttendance]);

  const filteredNavItems = navItems.filter(
    item => !item.roles || item.roles.includes(role)
  );

  const filteredAdminItems = adminItems.filter(
    item => !item.roles || item.roles.includes(role)
  );

  return (
    <>
      {/* Overlay for mobile */}
      {open && (
        <button
          type="button"
          aria-label="Tutup menu navigasi"
          className="fixed inset-0 z-[55] cursor-default bg-slate-950/35 backdrop-blur-[2px] lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        id="app-navigation-drawer"
        aria-label="Menu utama"
        className={cn(
          "fixed bottom-3 left-3 top-3 z-[60] flex h-auto w-[calc(100vw-1.5rem)] max-w-sm flex-col overflow-hidden rounded-[28px] border border-white/80 bg-white/95 shadow-[0_28px_80px_rgba(15,23,42,0.28)] backdrop-blur-2xl transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:static lg:z-auto lg:h-full lg:w-64 lg:translate-x-0 lg:rounded-none lg:border-y-0 lg:border-l-0 lg:border-r-slate-200/80 lg:bg-white/88 lg:shadow-none",
          open ? "visible translate-x-0" : "invisible -translate-x-[calc(100%+1.5rem)] lg:visible"
        )}
      >
        {/* Logo */}
        <div className="flex min-h-20 items-center gap-3 border-b border-slate-200/70 px-5 lg:min-h-18 lg:px-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-blue-100 bg-blue-50/80">
            <Image
              src="/logo-rumah-bumn.png"
              alt=""
              width={32}
              height={32}
              className="h-8 w-8 object-contain"
            />
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold tracking-[-0.01em] text-slate-900">Rumah BUMN</h2>
            <p className="text-xs font-medium text-blue-600">Makassar</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="ml-auto min-h-11 min-w-11 rounded-full bg-slate-100/80 text-slate-600 hover:bg-slate-200/80 lg:hidden"
            onClick={onClose}
            aria-label="Tutup menu"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Navigation */}
        <nav className="scrollbar-hide flex-1 overflow-y-auto p-4" aria-label="Navigasi aplikasi">
          <div className="space-y-1">
            <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
              Menu Utama
            </p>
            {filteredNavItems.map((item) => {
              const href = item.href === '/absensi' ? attendanceHref : item.href;
              const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
              return (
                <Link
                  key={item.href}
                  href={href}
                  onClick={onClose}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    "flex min-h-12 items-center gap-3 rounded-2xl px-3.5 py-3 text-sm font-semibold transition-all duration-200",
                    isActive
                      ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-[0_8px_22px_rgba(37,99,235,0.24)]"
                      : "text-slate-500 hover:bg-slate-100 hover:text-slate-900 active:scale-[0.98]"
                  )}
                >
                  <item.icon className="h-5 w-5 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </div>

          {filteredAdminItems.length > 0 && (
            <div className="mt-6 space-y-1 border-t border-slate-200/70 pt-5">
              <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                Admin Panel
              </p>
              {filteredAdminItems.map((item) => {
                const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(
                      "flex min-h-12 items-center gap-3 rounded-2xl px-3.5 py-3 text-sm font-semibold transition-all duration-200",
                      isActive
                        ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-[0_8px_22px_rgba(37,99,235,0.24)]"
                        : "text-slate-500 hover:bg-slate-100 hover:text-slate-900 active:scale-[0.98]"
                    )}
                  >
                    <item.icon className="h-5 w-5 shrink-0" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          )}
        </nav>

        {/* User Info at bottom */}
        {profile && (
          <div className="border-t border-slate-200/70 p-4">
            <div className="flex items-center gap-3 rounded-2xl bg-slate-50/90 p-3">
              {profile.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={profile.full_name}
                  loading="lazy"
                  className="h-10 w-10 rounded-full object-cover ring-2 ring-white"
                />
              ) : (
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-sm font-semibold text-white ring-2 ring-white">
                  {profile.full_name?.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="truncate text-sm font-medium">{profile.full_name}</p>
                <p className="truncate text-xs text-muted-foreground capitalize flex items-center gap-1">
                  {profile.role === 'pimpinan_sistem' ? <><Crown className="h-3 w-3" /> Pimpinan Sistem</> : profile.role === 'administrator_sistem' ? <><Shield className="h-3 w-3" /> Administrator Sistem</> : <><GraduationCap className="h-3 w-3" /> Peserta Magang</>}
                </p>
              </div>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
