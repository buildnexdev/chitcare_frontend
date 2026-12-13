import { useEffect, useState } from 'react';
import { suitFileApi, type SuitFileRecord } from '../../services/suitFileService';

/** Active, published suit files of a branch (the backend caps a page at 200). */
export function useBranchSuitFiles(branchId: string) {
  const [suitFiles, setSuitFiles] = useState<SuitFileRecord[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!branchId) {
      setSuitFiles([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    suitFileApi
      .list({ branchId: Number(branchId), page: 1, pageSize: 200 })
      .then((result) => {
        if (!cancelled) setSuitFiles(result.data ?? []);
      })
      .catch(() => {
        if (!cancelled) setSuitFiles([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [branchId]);

  return { suitFiles, loading };
}

export const suitFileOptionLabel = (file: SuitFileRecord) =>
  [file.suitFileCode, file.subscriberName, file.chitReference].filter(Boolean).join(' — ');
