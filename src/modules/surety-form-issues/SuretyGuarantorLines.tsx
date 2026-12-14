/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the surety guarantor lines for the surety form issues.
 */
import { useFormikContext } from 'formik';
import { Pencil, Plus, RotateCcw, ShieldCheck, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { MasterSection, ReqLabel } from '../../components/masters/MasterForm';
import { guarantorApi, type GuarantorListRecord } from '../../services/guarantorService';
import type { SuretyGuarantorLine } from '../../services/suretyFormIssueService';
import { todayIso } from '../member-receipts/receiptFormUtils';

/*
 * This function is used to define the LineFields type.
*/
type LineFields = {
  guarantorId: string;
  guarantorName: string;
  verifiedDate: string;
  guarantors: SuretyGuarantorLine[];
};

/*
 * This function is used to define the LineErrors type.
*/
type LineErrors = { name?: string; date?: string };

const NAME_MAX = 100;

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

/*
 * This function is used to define the renumber type.
*/
const renumber = (rows: SuretyGuarantorLine[]) =>
  rows.map((row, index) => ({ ...row, sortOrder: index + 1 }));

/*
 * This function is used to define the SuretyGuarantorLines type.
*/
export default function SuretyGuarantorLines({
  title = 'Guarantors',
  dateLabel = 'Verified Date',
  hint,
}: {
  title?: string;
  dateLabel?: string;
  hint?: string;
}) {
  const { values, errors, submitCount, setFieldValue, setValues } = useFormikContext<LineFields>();
  const [hits, setHits] = useState<GuarantorListRecord[]>([]);
  const [searching, setSearching] = useState(false);
  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [lineErrors, setLineErrors] = useState<LineErrors>({});
  const timer = useRef<number | undefined>(undefined);
  const searchSeq = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    if (editIndex !== null && editIndex >= values.guarantors.length) setEditIndex(null);
  }, [editIndex, values.guarantors.length]);

  const search = (text: string) => {
    window.clearTimeout(timer.current);
    const term = text.trim();
    if (term.length < 2) {
      searchSeq.current += 1;
      setHits([]);
      setSearching(false);
      return;
    }
    timer.current = window.setTimeout(() => {
      const seq = ++searchSeq.current;
      setSearching(true);
      guarantorApi
        .list({ search: term, page: 1, pageSize: 15 })
        .then((result) => {
          if (seq === searchSeq.current) setHits(result.data ?? []);
        })
        .catch(() => {
          if (seq === searchSeq.current) setHits([]);
        })
        .finally(() => {
          if (seq === searchSeq.current) setSearching(false);
        });
    }, 250);
  };

  const update = (patch: Partial<LineFields>) =>
    void setValues((current) => ({ ...current, ...patch }), true);

  const resetEntry = (patch: Partial<LineFields> = {}) => {
    setEditIndex(null);
    setLineErrors({});
    setHits([]);
    window.clearTimeout(timer.current);
    update({ guarantorId: '', guarantorName: '', verifiedDate: '', ...patch });
  };

  const addLine = () => {
    const name = values.guarantorName.trim();
    const guarantorId = values.guarantorId ? Number(values.guarantorId) : null;
    const next: LineErrors = {};
    if (!name) next.name = 'Guarantor name is required';
    else if (name.length < 2) next.name = 'Enter a valid guarantor name';
    else if (name.length > NAME_MAX) next.name = `Max ${NAME_MAX} characters`;
    else {
      const duplicate = values.guarantors.some(
        (row, index) =>
          index !== editIndex &&
          ((guarantorId !== null && row.guarantorId === guarantorId) ||
            row.guarantorName.trim().toLowerCase() === name.toLowerCase())
      );
      if (duplicate) next.name = 'This guarantor is already added';
    }
    if (values.verifiedDate && values.verifiedDate > todayIso()) {
      next.date = `${dateLabel} cannot be in the future`;
    }
    setLineErrors(next);
    if (next.name || next.date) return;

    const line: SuretyGuarantorLine = {
      guarantorId,
      guarantorName: name,
      verifiedDate: values.verifiedDate || null,
    };
    const rows = [...values.guarantors];
    if (editIndex !== null && editIndex < rows.length) rows[editIndex] = { ...rows[editIndex], ...line };
    else rows.push(line);
    resetEntry({ guarantors: renumber(rows) });
  };

  const listError =
    submitCount > 0 && typeof errors.guarantors === 'string' ? errors.guarantors : null;
  const verified = values.guarantors.filter((row) => row.verifiedDate).length;

  return (
    <MasterSection
      icon={<ShieldCheck size={15} />}
      title={title}
      hint={hint ?? 'Pick a guarantor from the master (type 2+ letters) or enter a name, then add it.'}
    >
      <div className="row g-2 g-md-3 align-items-start">
        <div className="col-12 col-md-7 col-xxl-5 position-relative">
          <ReqLabel required htmlFor="guarantorName">Guarantor Name</ReqLabel>
          <input
            id="guarantorName"
            name="guarantorName"
            autoComplete="off"
            maxLength={NAME_MAX}
            placeholder="Search guarantor master"
            value={values.guarantorName}
            className={`form-control${lineErrors.name ? ' is-invalid' : ''}`}
            onChange={(event: ChangeEvent<HTMLInputElement>) => {
              update({ guarantorName: event.target.value, guarantorId: '' });
              setLineErrors((current) => ({ ...current, name: undefined }));
              search(event.target.value);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                addLine();
              } else if (event.key === 'Escape') {
                setHits([]);
              }
            }}
          />
          {lineErrors.name ? <div className="gr-field-error">{lineErrors.name}</div> : null}
          {values.guarantorId ? (
            <small className="text-success">Linked to guarantor master</small>
          ) : searching ? (
            <small className="text-muted">Searching…</small>
          ) : null}
          {hits.length ? (
            <div
              className="list-group shadow-sm"
              style={{ position: 'absolute', zIndex: 20, left: 4, right: 4, maxHeight: 240, overflowY: 'auto' }}
            >
              {hits.map((hit) => (
                <button
                  key={hit.guarantorId}
                  type="button"
                  className="list-group-item list-group-item-action py-1 small"
                  onClick={() => {
                    update({
                      guarantorId: String(hit.guarantorId),
                      guarantorName: hit.guarantorName || '',
                    });
                    setLineErrors((current) => ({ ...current, name: undefined }));
                    setHits([]);
                  }}
                >
                  <strong>{hit.guarantorName}</strong>
                  {hit.guarantorCode ? ` (${hit.guarantorCode})` : ''}
                  {hit.mobileNumber ? <span className="text-muted"> · {hit.mobileNumber}</span> : null}
                </button>
              ))}
            </div>
          ) : null}
        </div>
        <div className="col-12 col-md-5 col-xxl-3">
          <ReqLabel htmlFor="verifiedDate">{dateLabel}</ReqLabel>
          <input
            id="verifiedDate"
            name="verifiedDate"
            type="date"
            max={todayIso()}
            value={values.verifiedDate}
            className={`form-control${lineErrors.date ? ' is-invalid' : ''}`}
            onChange={(event) => {
              void setFieldValue('verifiedDate', event.target.value);
              setLineErrors((current) => ({ ...current, date: undefined }));
            }}
          />
          {lineErrors.date ? <div className="gr-field-error">{lineErrors.date}</div> : null}
        </div>
        <div className="col-12 col-xxl-4">
          <label className="form-label branch-form-label d-none d-xxl-block">&nbsp;</label>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="sc-btn sc-btn--soft-primary" onClick={addLine}>
              <Plus size={15} />
              {editIndex !== null ? 'Update Surety' : 'Add Surety'}
            </button>
            <button type="button" className="sc-btn sc-btn--ghost" onClick={() => resetEntry()}>
              <RotateCcw size={14} />
              Clear
            </button>
          </div>
        </div>
      </div>

      <div className="cg-table-wrap rc-lines-wrap mt-3">
        <table className="cg-table enr-table rc-lines-table" style={{ minWidth: 520 }}>
          <thead>
            <tr>
              <th className="is-center">#</th>
              <th>Guarantor</th>
              <th>Source</th>
              <th>{dateLabel}</th>
              <th className="is-center">Edit</th>
              <th className="is-center">Remove</th>
            </tr>
          </thead>
          <tbody>
            {!values.guarantors.length ? (
              <tr className={listError ? 'rc-line-error' : undefined}>
                <td colSpan={6} className="cg-table-state">
                  No guarantors added yet.
                </td>
              </tr>
            ) : (
              values.guarantors.map((row, index) => (
                <tr
                  key={`${row.guarantorId ?? 'm'}-${row.guarantorName}-${index}`}
                  className={editIndex === index ? 'rc-inst-selected' : undefined}
                >
                  <td className="is-center">{index + 1}</td>
                  <td className="fw-semibold">{row.guarantorName}</td>
                  <td>{row.guarantorId ? 'Master' : 'Manual'}</td>
                  <td>{formatDate(row.verifiedDate)}</td>
                  <td className="is-center">
                    <button
                      type="button"
                      className="cg-action-btn is-edit"
                      title="Edit guarantor"
                      onClick={() => {
                        setEditIndex(index);
                        setLineErrors({});
                        setHits([]);
                        update({
                          guarantorId: row.guarantorId ? String(row.guarantorId) : '',
                          guarantorName: row.guarantorName,
                          verifiedDate: row.verifiedDate || '',
                        });
                      }}
                    >
                      <Pencil size={14} />
                    </button>
                  </td>
                  <td className="is-center">
                    <button
                      type="button"
                      className="cg-action-btn is-close"
                      title="Remove guarantor"
                      onClick={() => {
                        const guarantors = renumber(values.guarantors.filter((_, i) => i !== index));
                        if (editIndex === index) {
                          resetEntry({ guarantors });
                          return;
                        }
                        update({ guarantors });
                        if (editIndex !== null && editIndex > index) setEditIndex(editIndex - 1);
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
          {values.guarantors.length ? (
            <tfoot>
              <tr>
                <th colSpan={6}>
                  {values.guarantors.length} guarantor{values.guarantors.length === 1 ? '' : 's'} ·{' '}
                  {verified} verified
                </th>
              </tr>
            </tfoot>
          ) : null}
        </table>
      </div>
      {listError ? <div className="gr-field-error mt-2">{listError}</div> : null}
    </MasterSection>
  );
}
