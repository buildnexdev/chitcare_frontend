/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 23/12/2026
 * @description Shared Chit Group entry pieces for suite file master forms.
 */
import { ErrorMessage, useField } from 'formik';
import { Calendar, List, Save, X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useEntryPermission } from '../../permissions/useEntryPermission';

/*
 * This function is used to convert the ISO date to the display date.
*/
const toDisplayDate = (iso: string) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!match) return '';
  return `${match[3]}/${match[2]}/${match[1]}`;
};

/*
 * This function is used to convert the display date to the ISO date.
*/
const fromDisplayDate = (text: string) => {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text.trim());
  if (!match) return '';
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return '';
  }
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
};

/*
 * This function is used to create the entry row.
*/
export function EntryRow({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <label className="cg-entry-row">
      <span className="cg-entry-label">
        {label}
        {required ? <em>*</em> : null}
      </span>
      <span className="cg-entry-colon">:</span>
      <span className="cg-entry-control">{children}</span>
    </label>
  );
}

/*
 * This function is used to create the entry error.
*/
export function EntryError({ name }: { name: string }) {
  return (
    <ErrorMessage name={name}>
      {(message) => <div className="gr-field-error">{message}</div>}
    </ErrorMessage>
  );
}

/*
 * This function is used to create the date field.
*/
export function DateField({
  name,
  disabled,
  onValueChange,
}: {
  name: string;
  disabled?: boolean;
  onValueChange?: (value: string) => void;
}) {
  const [field, , helpers] = useField<string>(name);
  const pickerRef = useRef<HTMLInputElement>(null);
  const isoValue = String(field.value || '').slice(0, 10);
  const [textValue, setTextValue] = useState(toDisplayDate(isoValue));

  useEffect(() => {
    setTextValue(toDisplayDate(isoValue));
  }, [isoValue]);

  const apply = (iso: string) => {
    void helpers.setValue(iso);
    onValueChange?.(iso);
  };

  const commit = (next: string) => {
    setTextValue(next);
    const iso = fromDisplayDate(next);
    if (iso || next.trim() === '') apply(iso);
  };

  return (
    <span className="cg-entry-date">
      <input
        type="text"
        name={`${name}Display`}
        value={textValue}
        placeholder="DD/MM/YYYY"
        disabled={disabled}
        onChange={(event) => commit(event.target.value)}
        onBlur={() => {
          void helpers.setTouched(true);
          setTextValue(toDisplayDate(String(field.value || '').slice(0, 10)));
        }}
      />
      <button
        type="button"
        className="cg-entry-cal"
        disabled={disabled}
        aria-label="Choose date"
        onClick={() => pickerRef.current?.showPicker?.()}
      >
        <Calendar size={14} />
      </button>
      <input
        ref={pickerRef}
        type="date"
        value={isoValue}
        disabled={disabled}
        tabIndex={-1}
        onChange={(event) => apply(event.target.value)}
      />
    </span>
  );
}

/*
 * This function is used to create the legal entry actions.
*/
export function LegalEntryActions({
  readOnly,
  submitting,
  listPath,
}: {
  readOnly: boolean;
  submitting: boolean;
  listPath: string;
}) {
  /* Use navigate */
    const navigate = useNavigate();
  const { canSave } = useEntryPermission();
  /* Return the legal entry actions */
  return (
    <div className="cg-entry-actions">
      <div className="cg-entry-buttons">
        {!readOnly && canSave ? (
          <button type="submit" className="cg-entry-save" disabled={submitting}>
            <Save size={15} />
            {submitting ? 'Saving...' : 'Save'}
          </button>
        ) : null}
        <button type="button" className="cg-entry-cancel" onClick={() => navigate(listPath)}>
          <X size={15} />
          {readOnly ? 'Close' : 'Cancel'}
        </button>
        <button type="button" className="cg-entry-list" onClick={() => navigate(listPath)}>
          <List size={14} />
          Go To List
        </button>
      </div>
    </div>
  );
}
