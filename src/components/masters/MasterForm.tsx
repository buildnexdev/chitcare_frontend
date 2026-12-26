/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 10/12/2026
 * @description This file contains the components for the master form.
 */

import { ErrorMessage } from 'formik';
import { List, Printer, Save, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useEntryPermission } from '../../permissions/useEntryPermission';
import EntryUniqueCode from '../layout/EntryUniqueCode';
import { LoadingSpinner } from '../ui';
import '../../styles/employee-form.css';
import '../../styles/list-views.css';
import '../../styles/self-chit-form.css';
import '../../styles/master-crud.css';

/*
 * This function is used to define the MasterFormShellProps type.
*/
type MasterFormShellProps = {
  icon: ReactNode;
  title: string;
  subtitle?: string;
  listPath: string;
  listLabel?: string;
  codeEntity?: string;
  codeRecordId?: number | null;
  uniqueCode?: string | null;
  uniqueCodeLabel?: string;
  children: ReactNode;
};

/*
 * This function is used to define the MasterFormShell type.
*/
export function MasterFormShell({
  icon,
  title,
  subtitle,
  listPath,
  listLabel = 'Go To List',
  codeEntity,
  codeRecordId,
  uniqueCode,
  uniqueCodeLabel,
  children,
}: MasterFormShellProps) {
  return (
    <div className="sc-page">
      <section className="sc-card">
        <header className="sc-head">
          <span className="lv-head-icon" aria-hidden="true">
            {icon}
          </span>
          <div className="sc-head-text">
            <h1 className="sc-title">{title}</h1>
            {subtitle ? <p className="sc-subtitle">{subtitle}</p> : null}
          </div>
          {codeEntity || uniqueCode || uniqueCodeLabel ? (
            <EntryUniqueCode
              entity={codeEntity}
              label={uniqueCodeLabel}
              value={uniqueCode}
              recordId={codeRecordId}
            />
          ) : null}
          <Link to={listPath} className="sc-btn sc-btn--list">
            <List size={15} />
            <span>{listLabel}</span>
          </Link>
        </header>
        {children}
      </section>
    </div>
  );
}

/*
 * This function is used to define the MasterFormState type.
*/
export function MasterFormState({
  loading,
  error,
}: {
  loading?: boolean;
  error?: string | null;
}) {
  if (loading) {
    return (
      <div className="sc-section py-4 text-center">
        <LoadingSpinner label="Loading…" size="sm" />
      </div>
    );
  }
  if (error) {
    return (
      <div className="sc-section">
        <div className="alert alert-danger py-2 mb-0">{error}</div>
      </div>
    );
  }
  return null;
}

/*
 * This function is used to define the MasterSection type.
*/
export function MasterSection({
  icon,
  title,
  hint,
  children,
}: {
  icon?: ReactNode;
  title: string;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="sc-section">
      <h6 className="sc-section-title">
        {icon}
        {title}
      </h6>
      {hint ? <p className="sc-section-hint">{hint}</p> : null}
      {children}
    </section>
  );
}

/*
 * This function is used to define the ReqLabel type.
*/
export function ReqLabel({
  children,
  required,
  htmlFor,
}: {
  children: ReactNode;
  required?: boolean;
  htmlFor?: string;
}) {
  return (
    <label className="form-label branch-form-label" htmlFor={htmlFor}>
      {children}
      {required ? <span className="req"> *</span> : null}
    </label>
  );
}

/*
 * This function is used to define the MasterFieldError type.
*/
export function MasterFieldError({ name }: { name: string }) {
  return <ErrorMessage name={name} component="div" className="gr-field-error" />;
}

/*
 * This function is used to define the MasterFormActionsProps type.
*/
type MasterFormActionsProps = {
  readOnly?: boolean;
  submitting?: boolean;
  onCancel: () => void;
  saveLabel?: string;
  status?: string | null;
  extra?: ReactNode;
  showPrint?: boolean;
  onPrint?: () => void;
};

/*
 * This function is used to define the MasterFormActions type.
*/
export function MasterFormActions({
  readOnly,
  submitting,
  onCancel,
  saveLabel = 'Save',
  status,
  extra,
  showPrint,
  onPrint,
}: MasterFormActionsProps) {
  const { canSave, canPrint } = useEntryPermission();
  return (
    <>
      {status ? (
        <div className="sc-section pt-0">
          <div className="alert alert-danger py-2 mb-0">{status}</div>
        </div>
      ) : null}
      <footer className="sc-actions sc-actions--wrap">
        {extra}
        <button
          type="button"
          className="sc-btn sc-btn--cancel"
          disabled={submitting}
          onClick={onCancel}
        >
          <X size={15} />
          {readOnly ? 'Close' : 'Cancel'}
        </button>
        {!readOnly && canSave ? (
          <button type="submit" className="sc-btn sc-btn--success" disabled={submitting}>
            <Save size={15} />
            {submitting ? 'Saving...' : saveLabel}
          </button>
        ) : null}
        {showPrint && canPrint ? (
          <button
            type="button"
            className="sc-btn sc-btn--ghost"
            disabled={submitting}
            onClick={() => (onPrint ? onPrint() : window.print())}
          >
            <Printer size={15} />
            Print
          </button>
        ) : null}
      </footer>
    </>
  );
}
