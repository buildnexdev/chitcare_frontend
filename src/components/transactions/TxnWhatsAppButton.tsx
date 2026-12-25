/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 25/12/2026
 * @description Send to WhatsApp button for transaction list and entry pages.
 */
import { MessageCircle } from 'lucide-react';
import { sendTransactionEntryWhatsApp, sendTransactionListWhatsApp } from './txnWhatsApp';

export default function TxnWhatsAppButton({ kind }: { kind: 'list' | 'entry' }) {
  return (
    <button
      type="button"
      className={kind === 'list' ? 'cg-list-whatsapp' : 'cg-entry-whatsapp'}
      title="Send to WhatsApp"
      aria-label="Send to WhatsApp"
      onClick={() => (kind === 'list' ? sendTransactionListWhatsApp() : sendTransactionEntryWhatsApp())}
    >
      <MessageCircle size={15} />
      WhatsApp
    </button>
  );
}
