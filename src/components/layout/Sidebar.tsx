"use client"

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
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
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed left-0 top-0 z-50 flex h-full w-64 flex-col border-r bg-white transition-transform duration-300 lg:static lg:z-auto lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Logo */}
        <div className="flex h-16 items-center gap-2 border-b px-4">
          <Image
            src="/logo-rumah-bumn.png"
            alt="Rumah BUMN"
            width={28}
            height={28}
            className="h-7 w-7 object-contain"
          />
          <div>
            <h2 className="text-sm font-bold text-primary">Rumah BUMN</h2>
            <p className="text-xs text-muted-foreground">Makassar</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="ml-auto min-h-[44px] min-w-[44px] lg:hidden"
            onClick={onClose}
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto p-4">
          <div className="space-y-1">
            <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Menu Utama
            </p>
            {filteredNavItems.map((item) => {
              const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition-all duration-200 min-h-[48px]",
                    isActive
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground active:scale-[0.98]"
                  )}
                >
                  <item.icon className="h-5 w-5 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </div>

          {filteredAdminItems.length > 0 && (
            <div className="mt-6 space-y-1">
              <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Admin Panel
              </p>
              {filteredAdminItems.map((item) => {
                const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition-all duration-200 min-h-[48px]",
                      isActive
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-muted-foreground hover:bg-accent hover:text-accent-foreground active:scale-[0.98]"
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
          <div className="border-t p-4">
            <div className="flex items-center gap-3">
              {profile.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={profile.full_name}
                  loading="lazy"
                  className="h-9 w-9 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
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
