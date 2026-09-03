"use client"

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, Check, CheckCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useNotifications } from '@/hooks/useNotifications';
import { NotificationBanner } from './NotificationBanner';
import type { Notification, NotificationType } from '@/types/database';
import { generateGenZMessage } from '@/utils/gen-z-messages';

interface NotificationCenterProps {
  userId?: string;
  role?: string;
}

function getGenZMessageForNotif(type: NotificationType, leaveType?: string): string {
  switch (type) {
    case 'leave_approved':
      return leaveType === 'sakit'
        ? generateGenZMessage('leave_approved_sakit')
        : generateGenZMessage('leave_approved_izin');
    case 'leave_rejected':
      return generateGenZMessage('leave_rejected');
    case 'leave_hold':
      return generateGenZMessage('leave_hold');
    case 'leave_submitted':
      return generateGenZMessage('leave_submitted');
    default:
      return '';
  }
}

function timeAgo(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  
  if (diffMins < 1) return 'Baru saja';
  if (diffMins < 60) return `${diffMins} menit lalu`;
  if (diffHours < 24) return `${diffHours} jam lalu`;
  if (diffDays < 7) return `${diffDays} hari lalu`;
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}

export function NotificationCenter({ userId, role }: NotificationCenterProps) {
  const { notifications, unreadCount, markAsRead } = useNotifications(userId, role);
  const [open, setOpen] = useState(false);
  const [bannerQueue, setBannerQueue] = useState<Notification[]>([]);
  const [currentBanner, setCurrentBanner] = useState<Notification | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const lastNotifIdRef = useRef<string | null>(null);
  const router = useRouter();

  // Show banner for new notifications
  useEffect(() => {
    if (notifications.length > 0 && notifications[0].id !== lastNotifIdRef.current) {
      const newest = notifications[0];
      if (!newest.is_read && lastNotifIdRef.current !== null) {
        queueMicrotask(() => {
          setBannerQueue((prev) => [...prev, newest]);
        });
      }
      lastNotifIdRef.current = newest.id;
    }
  }, [notifications]);

  // Process banner queue
  useEffect(() => {
    if (!currentBanner && bannerQueue.length > 0) {
      const nextBanner = bannerQueue[0];
      queueMicrotask(() => {
        setCurrentBanner(nextBanner);
        setBannerQueue((prev) => prev.slice(1));
      });
    }
  }, [currentBanner, bannerQueue]);

  // Click outside to close
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNotifClick = (notif: Notification) => {
    markAsRead([notif.id]);
    setOpen(false);
    // Route based on notification type
    if (role === 'pimpinan_sistem') {
      if (notif.type === 'leave_verified') router.push('/admin/approval');
      else if (notif.type === 'leave_submitted') router.push('/admin/approval');
    } else if (role === 'administrator_sistem') {
      if (notif.type === 'leave_submitted') router.push('/admin/izin');
    } else {
      router.push('/izin');
    }
  };

  return (
    <>
      {/* Banner for new notifications */}
      {currentBanner && (
        <NotificationBanner
          type={currentBanner.type}
          title={currentBanner.title}
          message={getGenZMessageForNotif(currentBanner.type) || currentBanner.message}
          onClose={() => {
            markAsRead([currentBanner.id]);
            setCurrentBanner(null);
          }}
          onAction={() => handleNotifClick(currentBanner)}
          actionLabel="Lihat Sekarang"
        />
      )}

      {/* Bell icon with dropdown */}
      <div className="relative" ref={dropdownRef}>
        <Button
          variant="ghost"
          size="icon"
          className="relative rounded-full bg-white/55 text-slate-600 hover:bg-white hover:text-slate-900"
          onClick={() => setOpen(!open)}
          aria-label={unreadCount > 0 ? `Buka notifikasi, ${unreadCount} belum dibaca` : 'Buka notifikasi'}
          aria-expanded={open}
          aria-controls="notification-panel"
        >
          <Bell className="h-5 w-5" aria-hidden="true" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white animate-pulse">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Button>

        {open && (
          <div
            id="notification-panel"
            className="fixed left-3 right-3 top-[calc(env(safe-area-inset-top)+4.5rem)] z-[70] w-auto overflow-hidden rounded-[22px] border border-white/80 bg-white/95 shadow-[0_24px_70px_rgba(15,23,42,0.22)] backdrop-blur-2xl sm:absolute sm:left-auto sm:right-0 sm:top-12 sm:w-80"
          >
            <div className="flex min-h-14 items-center justify-between border-b border-slate-200/70 px-4 py-3">
              <h3 className="text-sm font-semibold">Notifikasi</h3>
              {unreadCount > 0 && (
                <button
                  onClick={() => markAsRead()}
                  className="flex min-h-10 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-primary hover:bg-blue-50"
                >
                  <CheckCheck className="h-3 w-3" />
                  Tandai semua dibaca
                </button>
              )}
            </div>
            <div className="max-h-[min(20rem,calc(100dvh-8rem))] overflow-y-auto overscroll-contain">
              {notifications.length === 0 ? (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  Belum ada notifikasi
                </div>
              ) : (
                notifications.slice(0, 20).map((notif) => (
                  <button
                    key={notif.id}
                    onClick={() => handleNotifClick(notif)}
                    className={cn(
                      'flex min-h-16 w-full items-start gap-3 border-b border-slate-100 px-4 py-3 text-left transition-colors hover:bg-slate-50 last:border-0',
                      !notif.is_read && 'bg-blue-50/50'
                    )}
                  >
                    <div className={cn(
                      'mt-1 h-2 w-2 rounded-full flex-shrink-0',
                      notif.is_read ? 'bg-transparent' : 'bg-blue-500'
                    )} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{notif.title}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2">{notif.message}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{timeAgo(notif.created_at)}</p>
                    </div>
                    {!notif.is_read && (
                      <Check className="h-4 w-4 text-muted-foreground flex-shrink-0 mt-1" />
                    )}
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
