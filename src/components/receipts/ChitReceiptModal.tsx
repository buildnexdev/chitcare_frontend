/**
 * @description Modal that shows the Form-XVII chit receipt and prints it.
 */
import { Printer, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import ChitReceiptSlip from './ChitReceiptSlip';
import type { ChitReceiptSlipData } from './chitReceiptModel';
import '../../styles/chit-receipt-slip.css';

export function useChitReceiptModal(onClose?: () => void) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<ChitReceiptSlipData | null>(null);

  const close = useCallback(() => {
    setOpen(false);
    setData(null);
    setLoading(false);
    onClose?.();
  }, [onClose]);

  const show = useCallback((slip: ChitReceiptSlipData) => {
    setData(slip);
    setLoading(false);
    setOpen(true);
  }, []);

  const showAsync = useCallback(async (loader: () => Promise<ChitReceiptSlipData>) => {
    setOpen(true);
    setLoading(true);
    setData(null);
    try {
      setData(await loader());
    } finally {
      setLoading(false);
    }
  }, []);

  const modal = open ? <ChitReceiptModal data={data} loading={loading} onClose={close} /> : null;
  return { show, showAsync, close, modal, open };
}

export default function ChitReceiptModal({
  data,
  loading,
  onClose,
}: {
  data: ChitReceiptSlipData | null;
  loading?: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return createPortal(
    <div className="chit-receipt-backdrop" role="presentation" onClick={onClose}>
      <div
        className="chit-receipt-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Chit receipt"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="chit-receipt-modal-bar">
          <strong>Chit Receipt</strong>
          <div>
            <button type="button" className="chit-receipt-print-btn" onClick={() => window.print()} disabled={!data}>
              <Printer size={15} />
              Print
            </button>
            <button type="button" className="chit-receipt-close-btn" onClick={onClose} aria-label="Close receipt">
              <X size={16} />
            </button>
          </div>
        </div>
        <div className="chit-receipt-modal-body">
          {loading || !data ? <p className="chit-receipt-loading">Loading receipt…</p> : <ChitReceiptSlip data={data} />}
        </div>
      </div>
    </div>,
    document.body
  );
}
