"use client"

import { useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, PartyPopper, X } from 'lucide-react';
import confetti from 'canvas-confetti';

interface SuccessPopupProps {
  open: boolean;
  onClose: () => void;
  title: string;
  message: string;
  icon?: 'check' | 'party';
  theme?: 'green' | 'blue' | 'purple';
  autoClose?: boolean;
  autoCloseDelay?: number;
  showConfetti?: boolean;
}

const themeMap = {
  green: {
    bg: 'from-green-500 to-emerald-600',
    iconBg: 'bg-white/20',
    ring: 'ring-green-300/50',
  },
  blue: {
    bg: 'from-blue-500 to-indigo-600',
    iconBg: 'bg-white/20',
    ring: 'ring-blue-300/50',
  },
  purple: {
    bg: 'from-purple-500 to-pink-600',
    iconBg: 'bg-white/20',
    ring: 'ring-purple-300/50',
  },
};

export function SuccessPopup({
  open,
  onClose,
  title,
  message,
  icon = 'check',
  theme = 'green',
  autoClose = true,
  autoCloseDelay = 2500,
  showConfetti = false,
}: SuccessPopupProps) {
  const fireConfetti = useCallback(() => {
    if (!showConfetti) return;
    const count = 200;
    const defaults = { origin: { y: 0.7 }, zIndex: 9999 };

    function fire(particleRatio: number, opts: confetti.Options) {
      confetti({
        ...defaults,
        ...opts,
        particleCount: Math.floor(count * particleRatio),
      });
    }

    fire(0.25, { spread: 26, startVelocity: 55 });
    fire(0.2, { spread: 60 });
    fire(0.35, { spread: 100, decay: 0.91, scalar: 0.8 });
    fire(0.1, { spread: 120, startVelocity: 25, decay: 0.92, scalar: 1.2 });
    fire(0.1, { spread: 120, startVelocity: 45 });
  }, [showConfetti]);

  useEffect(() => {
    if (open && showConfetti) {
      const timer = setTimeout(fireConfetti, 200);
      return () => clearTimeout(timer);
    }
  }, [open, showConfetti, fireConfetti]);

  useEffect(() => {
    if (open && autoClose) {
      const timer = setTimeout(onClose, autoCloseDelay);
      return () => clearTimeout(timer);
    }
  }, [open, autoClose, autoCloseDelay, onClose]);

  const colors = themeMap[theme];
  const IconComponent = icon === 'party' ? PartyPopper : CheckCircle2;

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
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />

          {/* Modal */}
          <motion.div
            className={`relative w-full max-w-sm rounded-2xl bg-gradient-to-br ${colors.bg} p-8 text-center text-white shadow-2xl ring-4 ${colors.ring}`}
            initial={{ opacity: 0, scale: 0.7, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 10 }}
            transition={{ type: 'spring', damping: 20, stiffness: 300 }}
          >
            {/* Close button */}
            <button
              onClick={onClose}
              className="absolute right-3 top-3 rounded-full p-1.5 text-white/70 transition-colors hover:bg-white/20 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Icon */}
            <motion.div
              className={`mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full ${colors.iconBg}`}
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', damping: 12, stiffness: 200, delay: 0.1 }}
            >
              <IconComponent className="h-10 w-10" />
            </motion.div>

            {/* Title */}
            <motion.h2
              className="mb-2 text-xl font-bold sm:text-2xl"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
            >
              {title}
            </motion.h2>

            {/* Message */}
            <motion.p
              className="text-sm leading-relaxed text-white/90 sm:text-base"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              {message}
            </motion.p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
