/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 29/12/2026
 * @description Open WhatsApp chats in one reused window so bulk send is one click.
 */

export type WhatsAppBulkTarget = {
  mobile: string;
  text: string;
  label: string;
};

const WINDOW_NAME = 'chitcareWaBulk';

export const digitsOnly = (value: string | null | undefined) => String(value ?? '').replace(/\D/g, '');

export const fillTemplate = (template: string, row: Record<string, string>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => row[key] ?? '');

export const whatsAppUrl = (mobile: string, text: string) => {
  const phone = digitsOnly(mobile);
  return phone.length >= 10
    ? `https://wa.me/91${phone.slice(-10)}?text=${encodeURIComponent(text)}`
    : `https://wa.me/?text=${encodeURIComponent(text)}`;
};

export const openWhatsAppChat = (mobile: string, text: string) => {
  window.open(whatsAppUrl(mobile, text), WINDOW_NAME, 'noopener,noreferrer');
};
