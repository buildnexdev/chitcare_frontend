import type { ReactNode } from 'react';

export type NotificationType = 'default' | 'info' | 'warning' | 'success' | 'danger';

export type AppNotification = {
  id: string;
  title: ReactNode;
  message: ReactNode;
  type: NotificationType;
  createdAt: number;
  duration: number;
};

type Listener = (items: AppNotification[]) => void;

const DEFAULT_DURATION = 4200;
const listeners = new Set<Listener>();
let items: AppNotification[] = [];

const emit = () => {
  for (const listener of listeners) {
    listener(items);
  }
};

const uid = () =>
  `ntf-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export const subscribeNotifications = (listener: Listener) => {
  listeners.add(listener);
  listener(items);
  return () => {
    listeners.delete(listener);
  };
};

export const dismissNotification = (id: string) => {
  items = items.filter((item) => item.id !== id);
  emit();
};

export const clearNotifications = () => {
  items = [];
  emit();
};

/**
 * Global animated toast notification.
 *
 * @example
 * showNotification(
 *   'title', // String, HTML or Component
 *   'message', // String, HTML or Component
 *   'type' // 'default' || 'info' || 'warning' || 'success' || 'danger',
 * );
 */
export const showNotification = (
  title: ReactNode,
  message: ReactNode,
  type: NotificationType = 'default',
  duration = DEFAULT_DURATION
) => {
  const id = uid();
  const next: AppNotification = {
    id,
    title,
    message,
    type,
    createdAt: Date.now(),
    duration: Math.max(1200, duration),
  };
  items = [next, ...items].slice(0, 5);
  emit();

  if (next.duration > 0) {
    window.setTimeout(() => {
      dismissNotification(id);
    }, next.duration);
  }

  return id;
};

export const notifySuccess = (title: ReactNode, message: ReactNode = '') =>
  showNotification(title, message, 'success');

export const notifyError = (title: ReactNode, message: ReactNode = '') =>
  showNotification(title, message, 'danger');

export const notifyInfo = (title: ReactNode, message: ReactNode = '') =>
  showNotification(title, message, 'info');

export const notifyWarning = (title: ReactNode, message: ReactNode = '') =>
  showNotification(title, message, 'warning');
