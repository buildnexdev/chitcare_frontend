/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the surety guarantor lines for the surety form issues.
 */
import { useFormikContext } from 'formik';
import { Users } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { guarantorApi, type GuarantorListRecord } from '../../services/guarantorService';
import type { SuretyGuarantorLine } from '../../services/suretyFormIssueService';
import { DateField, EntryRow } from '../suiteFileMasters/legalEntry';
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

const NAME_MAX = 180;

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
  title = 'Guarantors Selection',
  dateLabel = 'Verify Date',
}: {
  title?: string;
  dateLabel?: string;
  hint?: string;
}) {
  const { values, errors, submitCount, setValues } = useFormikContext<LineFields>();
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

  return (
    <>
      <section>
        <h3 className="cg-entry-section-head">
          <Users size={15} aria-hidden="true" />
          {title}
        </h3>
        <div className="rc-surety-grid">
          <div className="cg-entry-col rc-refund-form">
            <EntryRow label="Guarantor">
              <span className="rc-surety-search">
                <input
                  id="guarantorName"
                  name="guarantorName"
                  autoComplete="off"
                  maxLength={NAME_MAX}
                  value={values.guarantorName}
                  aria-label="Guarantor"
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
                {hits.length ? (
                  <div className="list-group shadow-sm">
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
              </span>
              {lineErrors.name ? <div className="gr-field-error">{lineErrors.name}</div> : null}
              {searching ? <div className="gr-field-error">Searching…</div> : null}
            </EntryRow>
          </div>
          <div className="cg-entry-col rc-refund-form">
            <EntryRow label={dateLabel}>
              <DateField name="verifiedDate" />
              {lineErrors.date ? <div className="gr-field-error">{lineErrors.date}</div> : null}
            </EntryRow>
          </div>
        </div>
        <div className="rc-surety-actions">
          <button type="button" onClick={addLine}>
            {editIndex !== null ? 'Update Surety' : 'Add Surety'}
          </button>
          <button type="button" onClick={() => resetEntry()}>
            Clear
          </button>
        </div>
      </section>

      <section>
        <h3 className="cg-entry-section-head">
          <Users size={15} aria-hidden="true" />
          Guarantors Information
        </h3>
        <table className="rc-surety-table">
          <thead>
            <tr>
              <th className="is-center">S.No</th>
              <th>Operations</th>
              <th>Name</th>
              <th>{dateLabel === 'Verify Date' ? 'Verified Date' : dateLabel}</th>
            </tr>
          </thead>
          <tbody>
            {!values.guarantors.length ? (
              <tr className={listError ? 'rc-line-error' : undefined}>
                <td colSpan={4} className="cg-table-state">
                  No guarantors added yet.
                </td>
              </tr>
            ) : (
              values.guarantors.map((row, index) => (
                <tr
                  key={`${row.guarantorId ?? 'm'}-${row.guarantorName}-${index}`}
                  className={editIndex === index ? 'table-active' : undefined}
                >
                  <td className="is-center">{index + 1}</td>
                  <td>
                    <button
                      type="button"
                      className="rc-line-link"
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
                      Edit
                    </button>
                    <button
                      type="button"
                      className="rc-line-link"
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
                      Delete
                    </button>
                  </td>
                  <td>{row.guarantorName}</td>
                  <td>{formatDate(row.verifiedDate)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        {listError ? <div className="gr-field-error">{listError}</div> : null}
      </section>
    </>
  );
}
