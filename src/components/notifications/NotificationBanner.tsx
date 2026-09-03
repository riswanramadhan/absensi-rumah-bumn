"use client"

import { useEffect, useState } from 'react';
import { X, Bell, CheckCircle2, XCircle, AlertTriangle, Send, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { NotificationType } from '@/types/database';

interface NotificationBannerProps {
  type: NotificationType;
  title: string;
  message: string;
  onClose: () => void;
  onAction?: () => void;
  actionLabel?: string;
  autoDisimisMs?: number;
}

const typeConfig: Record<NotificationType, {
  icon: typeof Bell;
  bg: string;
  border: string;
  iconColor: string;
  titleColor: string;
}> = {
  leave_submitted: {
    icon: Send,
    bg: 'bg-gradient-to-r from-blue-50 to-indigo-50',
    border: 'border-blue-200',
    iconColor: 'text-blue-500',
    titleColor: 'text-blue-800',
  },
  leave_approved: {
    icon: CheckCircle2,
    bg: 'bg-gradient-to-r from-green-50 to-emerald-50',
    border: 'border-green-200',
    iconColor: 'text-green-500',
    titleColor: 'text-green-800',
  },
  leave_rejected: {
    icon: XCircle,
    bg: 'bg-gradient-to-r from-orange-50 to-red-50',
    border: 'border-orange-200',
    iconColor: 'text-orange-500',
    titleColor: 'text-orange-800',
  },
  leave_hold: {
    icon: AlertTriangle,
    bg: 'bg-gradient-to-r from-yellow-50 to-amber-50',
    border: 'border-yellow-200',
    iconColor: 'text-yellow-600',
    titleColor: 'text-yellow-800',
  },
  leave_verified: {
    icon: ShieldCheck,
    bg: 'bg-gradient-to-r from-purple-50 to-violet-50',
    border: 'border-purple-200',
    iconColor: 'text-purple-500',
    titleColor: 'text-purple-800',
  },
};

export function NotificationBanner({
  type,
  title,
  message,
  onClose,
  onAction,
  actionLabel,
  autoDisimisMs = 7000,
}: NotificationBannerProps) {
  const [visible, setVisible] = useState(false);
  const [exiting, setExiting] = useState(false);
  const config = typeConfig[type] || typeConfig.leave_submitted;
  const Icon = config.icon;

  useEffect(() => {
    // Slide in
    const showTimer = setTimeout(() => setVisible(true), 50);
    
    // Auto dismiss
    const dismissTimer = setTimeout(() => {
      handleClose();
    }, autoDisimisMs);

    return () => {
      clearTimeout(showTimer);
      clearTimeout(dismissTimer);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoDisimisMs]);

  const handleClose = () => {
    setExiting(true);
    setTimeout(() => {
      onClose();
    }, 300);
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'fixed right-4 top-[calc(env(safe-area-inset-top)+1rem)] z-[100] w-[380px] max-w-[calc(100vw-2rem)] rounded-[22px] border shadow-[0_20px_55px_rgba(15,23,42,0.18)] backdrop-blur-xl transition-all duration-300 ease-out',
        config.bg,
        config.border,
        visible && !exiting ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'
      )}
    >
      <div className="flex items-start gap-3 p-4">
        <div className={cn('mt-0.5 rounded-full bg-white/80 p-2 shadow-sm', config.iconColor)}>
          <Icon className="h-5 w-5" />
        </div>
        <div className="flex-1 min-w-0">
          <p className={cn('text-sm font-semibold', config.titleColor)}>{title}</p>
          <p className="mt-0.5 text-xs text-gray-600 line-clamp-2">{message}</p>
          {onAction && actionLabel && (
            <button
              onClick={() => { onAction(); handleClose(); }}
              className="mt-2 text-xs font-medium text-primary hover:underline"
            >
              {actionLabel}
            </button>
          )}
        </div>
        <button
          onClick={handleClose}
          className="flex h-9 w-9 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-white/60 hover:text-gray-600"
          aria-label="Tutup notifikasi"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
