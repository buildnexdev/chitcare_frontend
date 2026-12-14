/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the notification host for the components ui.
 */
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { isValidElement, useEffect, useState, type ReactNode } from 'react';
import {
  dismissNotification,
  subscribeNotifications,
  type AppNotification,
  type NotificationType,
} from '../../utils/notifications';

const ICONS: Record<NotificationType, typeof Info> = {
  default: Info,
  info: Info,
  warning: AlertTriangle,
  success: CheckCircle2,
  danger: XCircle,
};

/*
 * This function is used to define the renderContent type.
*/
const renderContent = (value: ReactNode) => {
  if (value == null || value === '') return null;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed.startsWith('<') && trimmed.endsWith('>')) {
      return <span dangerouslySetInnerHTML={{ __html: trimmed }} />;
    }
    return value;
  }
  if (isValidElement(value) || typeof value === 'number') return value;
  return String(value);
};

/*
 * This function is used to define the NotificationCard type.
*/
function NotificationCard({ item }: { item: AppNotification }) {
  const Icon = ICONS[item.type] ?? Info;
  return (
    <div
      className={`ui-notification ui-notification--${item.type}${item.exiting ? ' is-exiting' : ''}`}
      role="alert"
      aria-live="polite"
    >
      <div className="ui-notification-icon" aria-hidden="true">
        <Icon size={18} strokeWidth={2.2} />
      </div>
      <div className="ui-notification-body">
        {item.title ? <div className="ui-notification-title">{renderContent(item.title)}</div> : null}
        {item.message ? (
          <div className="ui-notification-message">{renderContent(item.message)}</div>
        ) : null}
      </div>
      <button
        type="button"
        className="ui-notification-close"
        aria-label="Dismiss notification"
        onClick={() => dismissNotification(item.id)}
      >
        <X size={14} />
      </button>
      {!item.exiting ? (
        <span className="ui-notification-progress" style={{ animationDuration: `${item.duration}ms` }} />
      ) : null}
    </div>
  );
}

/*
 * This function is used to define the NotificationHost type.
*/
export default function NotificationHost() {
  const [items, setItems] = useState<AppNotification[]>([]);

  useEffect(() => subscribeNotifications(setItems), []);

  if (!items.length) return null;

  return (
    <div className="ui-notification-host" aria-label="Notifications">
      {items.map((item) => (
        <NotificationCard key={item.id} item={item} />
      ))}
    </div>
  );
}
