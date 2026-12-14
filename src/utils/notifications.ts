/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the notifications for the utils.
 */
import type { ReactNode } from 'react';

/*
 * This function is used to define the NotificationType type.
*/
export type NotificationType = 'default' | 'info' | 'warning' | 'success' | 'danger';

/*
 * This function is used to define the AppNotification type.
*/
export type AppNotification = {
  id: string;
  title: ReactNode;
  message: ReactNode;
  type: NotificationType;
  createdAt: number;
  duration: number;
  exiting?: boolean;
};

/*
 * This function is used to define the Listener type.
*/
type Listener = (items: AppNotification[]) => void;

const DEFAULT_DURATION = 4200;
const EXIT_MS = 280;
const listeners = new Set<Listener>();
let items: AppNotification[] = [];
const exitTimers = new Map<string, number>();

/*
 * This function is used to define the emit type.
*/
const emit = () => {
  for (const listener of listeners) {
    listener(items);
  }
};

/*
 * This function is used to define the uid type.
*/
const uid = () =>
  `ntf-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/*
 * This function is used to define the subscribeNotifications type.
*/
export const subscribeNotifications = (listener: Listener) => {
  listeners.add(listener);
  listener(items);
  return () => {
    listeners.delete(listener);
  };
};

/*
 * This function is used to define the removeNow type.
*/
const removeNow = (id: string) => {
  const timer = exitTimers.get(id);
  if (timer) {
    window.clearTimeout(timer);
    exitTimers.delete(id);
  }
  items = items.filter((item) => item.id !== id);
  emit();
};

/*
 * This function is used to define the dismissNotification type.
*/
export const dismissNotification = (id: string) => {
  const current = items.find((item) => item.id === id);
  if (!current) return;
  if (current.exiting) {
    removeNow(id);
    return;
  }

  items = items.map((item) => (item.id === id ? { ...item, exiting: true } : item));
  emit();

  const timer = window.setTimeout(() => removeNow(id), EXIT_MS);
  exitTimers.set(id, timer);
};

/*
 * This function is used to define the clearNotifications type.
*/
export const clearNotifications = () => {
  for (const timer of exitTimers.values()) {
    window.clearTimeout(timer);
  }
  exitTimers.clear();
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
  items = [next, ...items.filter((item) => !item.exiting)].slice(0, 5);
  emit();

  if (next.duration > 0) {
    window.setTimeout(() => {
      dismissNotification(id);
    }, next.duration);
  }

  return id;
};

/*
 * This function is used to define the notifySuccess type.
*/
export const notifySuccess = (title: ReactNode, message: ReactNode = '') =>
  showNotification(title, message, 'success');

/*
 * This function is used to define the notifyError type.
*/
export const notifyError = (title: ReactNode, message: ReactNode = '') =>
  showNotification(title, message, 'danger');

/*
 * This function is used to define the notifyInfo type.
*/
export const notifyInfo = (title: ReactNode, message: ReactNode = '') =>
  showNotification(title, message, 'info');

/*
 * This function is used to define the notifyWarning type.
*/
export const notifyWarning = (title: ReactNode, message: ReactNode = '') =>
  showNotification(title, message, 'warning');
