"use client"

import { useState, useEffect, useCallback, useMemo } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Notification } from '@/types/database';

export function useNotifications(userId?: string, role?: string) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const supabase = useMemo(() => createClient(), []);

  const fetchNotifications = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const { data } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(30);
      
      const notifs = (data || []) as Notification[];
      setNotifications(notifs);
      setUnreadCount(notifs.filter(n => !n.is_read).length);
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    } finally {
      setLoading(false);
    }
  }, [userId, supabase]);

  const markAsRead = useCallback(async (notificationIds?: string[]) => {
    if (!userId) return;
    try {
      if (notificationIds) {
        await supabase
          .from('notifications')
          .update({ is_read: true })
          .eq('user_id', userId)
          .in('id', notificationIds);
      } else {
        await supabase
          .from('notifications')
          .update({ is_read: true })
          .eq('user_id', userId)
          .eq('is_read', false);
      }
      setNotifications(prev => prev.map(n => 
        (!notificationIds || notificationIds.includes(n.id)) ? { ...n, is_read: true } : n
      ));
      setUnreadCount(prev => notificationIds ? Math.max(0, prev - notificationIds.length) : 0);
    } catch (err) {
      console.error('Failed to mark notifications as read:', err);
    }
  }, [userId, supabase]);

  // Subscribe to realtime notifications
  useEffect(() => {
    if (!userId) return;

    fetchNotifications();

    const channelScope = role || 'all';

    const channel = supabase
      .channel(`notifications-${userId}-${channelScope}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        (payload: { new: Record<string, unknown> }) => {
          const newNotif = payload.new as unknown as Notification;
          setNotifications(prev => [newNotif, ...prev]);
          setUnreadCount(prev => prev + 1);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchNotifications, role, supabase, userId]);

  return {
    notifications,
    unreadCount,
    loading,
    fetchNotifications,
    markAsRead,
  };
}
