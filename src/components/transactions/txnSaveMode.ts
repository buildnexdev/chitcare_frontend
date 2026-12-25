/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 24/12/2026
 * @description Save, Save & New, and Save & Print intent for transaction entry pages.
 */
import { useRef } from 'react';
import type { NavigateFunction } from 'react-router-dom';
import { notifySuccess } from '../ui';

export type TxnSaveMode = 'list' | 'new' | 'print';

export function useTxnSaveMode() {
  const modeRef = useRef<TxnSaveMode>('list');
  return {
    mark(mode: TxnSaveMode) {
      modeRef.current = mode;
    },
    take(): TxnSaveMode {
      const mode = modeRef.current;
      modeRef.current = 'list';
      return mode;
    },
  };
}

export async function finishTxnSave(options: {
  mode: TxnSaveMode;
  isEdit: boolean;
  flash: string;
  listPath: string;
  navigate: NavigateFunction;
  print?: () => void;
  resetForNew?: () => void | Promise<void>;
}) {
  if (options.mode === 'print') options.print?.();
  if (!options.isEdit && options.mode === 'new' && options.resetForNew) {
    notifySuccess(options.flash);
    await options.resetForNew();
    return;
  }
  options.navigate(options.listPath, { state: { flash: options.flash } });
}
