/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 23/12/2026
 * @description Unique code badge shown on the right of entry pages.
 */
import { useEffect, useState } from 'react';
import { uniqueCodeApi } from '../../services/uniqueCodeService';
import '../../styles/entry-unique-code.css';

type EntryUniqueCodeProps = {
  entity?: string;
  label?: string;
  value?: string | null;
  recordId?: number | null;
};

export function useEntryUniqueCode(
  entity?: string,
  existing?: string | null,
  recordId?: number | null
) {
  const [code, setCode] = useState(existing?.trim() || '');
  const [loading, setLoading] = useState(Boolean(entity) && !existing);

  useEffect(() => {
    if (existing?.trim()) {
      setCode(existing.trim());
      setLoading(false);
      return;
    }
    if (!entity) {
      setCode('');
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const request =
      recordId && Number.isInteger(recordId) && recordId > 0
        ? uniqueCodeApi.record(entity, recordId)
        : uniqueCodeApi.next(entity);
    void request
      .then((next) => {
        if (!cancelled) setCode(next.code);
      })
      .catch(() => {
        if (!cancelled) setCode('');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [entity, existing, recordId]);

  return { code, loading };
}

export default function EntryUniqueCode({
  entity,
  label = 'Code',
  value,
  recordId,
}: EntryUniqueCodeProps) {
  const preview = useEntryUniqueCode(entity, value, recordId);
  const shown = value?.trim() || preview.code;

  return (
    <div className="entry-unique-code" aria-live="polite">
      <span className="entry-unique-code-label">{label}</span>
      <strong className="entry-unique-code-value">{preview.loading && !shown ? '…' : shown || '—'}</strong>
    </div>
  );
}
