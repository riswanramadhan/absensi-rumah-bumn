"use client"

import { motion, AnimatePresence } from 'framer-motion';
import { PartyPopper, Heart, Info, Clock, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import confetti from 'canvas-confetti';
import { useEffect, useCallback } from 'react';

interface ApprovalPopupProps {
  open: boolean;
  onClose: () => void;
  type: 'izin' | 'sakit';
  status: 'approved' | 'rejected' | 'hold';
  message: string;
  reviewerNotes?: string;
}

const statusConfig = {
  approved: {
    izin: {
      bg: 'from-green-500 to-emerald-600',
      title: 'Izin Disetujui!',
      icon: PartyPopper,
      ring: 'ring-green-300/50',
    },
    sakit: {
      bg: 'from-blue-500 to-cyan-600',
      title: 'Izin Sakit Disetujui!',
      icon: Heart,
      ring: 'ring-blue-300/50',
    },
  },
  rejected: {
    izin: {
      bg: 'from-orange-500 to-red-500',
      title: 'Izin Ditolak',
      icon: Info,
      ring: 'ring-orange-300/50',
    },
    sakit: {
      bg: 'from-orange-500 to-red-500',
      title: 'Izin Sakit Ditolak',
      icon: Info,
      ring: 'ring-orange-300/50',
    },
  },
  hold: {
    izin: {
      bg: 'from-yellow-500 to-amber-600',
      title: 'Izin Di-hold',
      icon: Clock,
      ring: 'ring-yellow-300/50',
    },
    sakit: {
      bg: 'from-yellow-500 to-amber-600',
      title: 'Izin Sakit Di-hold',
      icon: Clock,
      ring: 'ring-yellow-300/50',
    },
  },
};

export function ApprovalPopup({
  open,
  onClose,
  type,
  status,
  message,
  reviewerNotes,
}: ApprovalPopupProps) {
  const config = statusConfig[status][type];
  const Icon = config.icon;

  const fireConfetti = useCallback(() => {
    if (status !== 'approved') return;
    const count = 150;
    const defaults = { origin: { y: 0.7 }, zIndex: 9999 };
    confetti({ ...defaults, particleCount: Math.floor(count * 0.3), spread: 50, startVelocity: 55 });
    confetti({ ...defaults, particleCount: Math.floor(count * 0.4), spread: 90 });
    confetti({ ...defaults, particleCount: Math.floor(count * 0.3), spread: 120, decay: 0.91, scalar: 0.8 });
  }, [status]);

  useEffect(() => {
    if (open && status === 'approved') {
      const timer = setTimeout(fireConfetti, 300);
      return () => clearTimeout(timer);
    }
  }, [open, status, fireConfetti]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[200] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          {/* Backdrop */}
          <motion.div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />

          {/* Modal */}
          <motion.div
            className={`relative w-full max-w-sm rounded-2xl bg-gradient-to-br ${config.bg} p-8 text-center text-white shadow-2xl ring-4 ${config.ring}`}
            initial={{ opacity: 0, scale: 0.6, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 15 }}
            transition={{ type: 'spring', damping: 18, stiffness: 250 }}
          >
            {/* Close */}
            <button
              onClick={onClose}
              className="absolute right-3 top-3 rounded-full p-1.5 text-white/70 transition-colors hover:bg-white/20 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Icon */}
            <motion.div
              className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-white/20"
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', damping: 12, stiffness: 200, delay: 0.1 }}
            >
              <Icon className="h-10 w-10" />
            </motion.div>

            {/* Title */}
            <motion.h2
              className="mb-3 text-xl font-bold sm:text-2xl"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
            >
              {config.title}
            </motion.h2>

            {/* Gen-Z Message */}
            <motion.p
              className="mb-4 text-sm leading-relaxed text-white/90 sm:text-base"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              {message}
            </motion.p>

            {/* Reviewer Notes */}
            {reviewerNotes && (
              <motion.div
                className="mb-4 rounded-lg bg-white/15 p-3 text-left text-sm"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
              >
                <p className="mb-1 font-semibold text-white/80">Catatan:</p>
                <p className="text-white/90">{reviewerNotes}</p>
              </motion.div>
            )}

            {/* Close button */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <Button
                onClick={onClose}
                className="min-h-[48px] w-full bg-white/20 text-white hover:bg-white/30 font-semibold text-base"
              >
                Tutup
              </Button>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
