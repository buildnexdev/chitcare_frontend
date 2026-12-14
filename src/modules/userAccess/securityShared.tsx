/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the security shared for the user access.
 */
import { useEffect, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import '../../styles/report-shared.css';
import '../../styles/security.css';

export const PAGE_SIZES = [10, 20, 50, 100];

/*
 * This function is used to define the rangeLabel type.
*/
export const rangeLabel = (page: number, pageSize: number, total: number) => {
  if (total === 0) return 'No records';
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  return `Showing ${from}–${to} of ${total}`;
};

/*
 * This function is used to define the formatDateTime type.
*/
export const formatDateTime = (value: string | null | undefined) => {
  if (!value) return '—';
  const text = String(value).replace('T', ' ').slice(0, 19);
  const [date, time = ''] = text.split(' ');
  return `${date.split('-').reverse().join('/')} ${time.slice(0, 8)}`.trim();
};

const BROWSER_PATTERNS: [string, RegExp][] = [
  ['Edge', /Edg\/(\d+)/],
  ['Opera', /OPR\/(\d+)/],
  ['Firefox', /Firefox\/(\d+)/],
  ['Chrome', /Chrome\/(\d+)/],
  ['Safari', /Version\/(\d+).*Safari/],
];

const OS_PATTERNS: [string, RegExp][] = [
  ['Windows', /Windows/],
  ['Android', /Android/],
  ['iOS', /iPhone|iPad/],
  ['macOS', /Mac OS X/],
  ['Linux', /Linux/],
];

/** Shortens a raw user-agent string to e.g. "Chrome 150 · Windows". */
export const browserLabel = (userAgent: string | null | undefined) => {
  if (!userAgent) return '—';
  const browser = BROWSER_PATTERNS.find(([, pattern]) => pattern.test(userAgent));
  const os = OS_PATTERNS.find(([, pattern]) => pattern.test(userAgent));
  if (!browser && !os) return userAgent.length > 40 ? `${userAgent.slice(0, 40)}…` : userAgent;
  const name = browser ? `${browser[0]} ${userAgent.match(browser[1])?.[1] ?? ''}`.trim() : 'Browser';
  return os ? `${name} · ${os[0]}` : name;
};

/*
 * This function is used to define the SecuritySearch type.
*/
export function SecuritySearch({
  value,
  placeholder,
  onChange,
  onSubmit,
}: {
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
}) {
  return (
    <div className="sec-search">
      <Search size={16} />
      <input
        type="search"
        className="form-control"
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') onSubmit?.();
        }}
      />
    </div>
  );
}

/*
 * This function is used to define the SecurityPager type.
*/
export function SecurityPager({
  page,
  pageSize,
  total,
  loading,
  onPage,
  onPageSize,
}: {
  page: number;
  pageSize: number;
  total: number;
  loading?: boolean;
  onPage: (page: number) => void;
  onPageSize?: (size: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className="sec-pager">
      <span>{rangeLabel(page, pageSize, total)}</span>
      <div className="sec-pager-controls">
        {onPageSize ? (
          <label className="d-inline-flex align-items-center gap-2 mb-0">
            Per page
            <select
              className="form-select"
              value={pageSize}
              onChange={(event) => onPageSize(Number(event.target.value))}
            >
              {PAGE_SIZES.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <button
          type="button"
          className="btn btn-light rpt-btn sec-icon-btn"
          disabled={page <= 1 || loading}
          onClick={() => onPage(page - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft size={16} />
        </button>
        <span className="sec-pager-page">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          className="btn btn-light rpt-btn sec-icon-btn"
          disabled={page >= totalPages || loading}
          onClick={() => onPage(page + 1)}
          aria-label="Next page"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

/*
 * This function is used to define the SecurityModal type.
*/
export function SecurityModal({
  title,
  size,
  onClose,
  children,
}: {
  title: string;
  size?: 'lg';
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <>
      <div className="modal-backdrop fade show" onClick={onClose} />
      <div className="modal fade show d-block sec-modal" tabIndex={-1} role="dialog" aria-modal="true" onClick={onClose}>
        <div
          className={`modal-dialog modal-dialog-centered modal-dialog-scrollable${size ? ` modal-${size}` : ''}`}
          onClick={(event) => event.stopPropagation()}
        >
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">{title}</h5>
              <button type="button" className="btn-close" aria-label="Close" onClick={onClose} />
            </div>
            <div className="modal-body">{children}</div>
            <div className="modal-footer">
              <button type="button" className="btn btn-light rpt-btn" onClick={onClose}>
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
