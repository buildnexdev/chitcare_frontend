/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the use place form record for the places.
 */
import { useEffect, useState } from 'react';
import { useLocation, useParams, useSearchParams } from 'react-router-dom';
import { getApiMessage } from '../../services/apiEnvelope';

/*
 * This function is used to define the usePlaceFormRecord type.
*/
export function usePlaceFormRecord<T>(get: (id: number) => Promise<T>, entityLabel: string) {
  const { id } = useParams();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const readOnly = searchParams.get('view') === '1' || location.pathname.endsWith('/view');
  const recordId = id ? Number(id) : null;
  const isEdit = recordId !== null && !Number.isNaN(recordId);

  const [record, setRecord] = useState<T | null>(null);
  const [loading, setLoading] = useState(isEdit);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isEdit || recordId === null) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    void get(recordId)
      .then((data) => {
        if (!cancelled) setRecord(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(getApiMessage(err, `Unable to load ${entityLabel}.`));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEdit, recordId]);

  return { recordId, isEdit, readOnly, record, loading, error };
}
