/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file is used to create the hr report shell for the HR modules.
 */
import { useEffect, useMemo, useState, type ComponentType, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { usePermissions } from '../../../permissions/PermissionContext';
import { matchCatalogPath } from '../../../permissions/routeAccess';
import { PageHeader, StatusBadge } from '../../../components/ui';
import { ReportCard, ReportStat, ReportTableState } from '../../reports/enrollments/reportShared';
import type { ReportExportInput } from '../../reports/enrollments/reportExport';
import { SecurityPager } from '../../userAccess/securityShared';
import { ExportButtons, runExport } from '../hrShared';
import '../../../styles/employee-list.css';
import '../../../styles/security.css';
import '../../../styles/attendance.css';
import '../../../styles/hr-modules.css';

/* Create the report column */
export type ReportColumn = { header: string; align?: 'left' | 'right' | 'center' };

/* Create the report cell */
export type ReportCell = string | number;

/* Create the report stat item */
export type ReportStatItem = { label: string; value: string; tone?: 'default' | 'primary' | 'success' | 'warning' };

/* Create the props */
type Props = {
  title: string;
  description: string;
  icon: ComponentType<{ size?: number; strokeWidth?: number }>;
  fileName: string;
  orientation?: ReportExportInput['orientation'];
  meta: [string, string][];
  filters: ReactNode;
  stats: ReportStatItem[];
  columns: ReportColumn[];
  rows: ReportCell[][];
  footer?: ReportCell[];
  loading: boolean;
  error: string | null;
  emptyText: string;
  /** Changes whenever the data set is reloaded, so paging resets to page 1. */
  resetKey: unknown;
};

/* Hr report shell uses the current route for export permission. */

/* Create the align class */
const alignClass = (align?: ReportColumn['align']) => (align === 'right' ? 'text-end' : align === 'center' ? 'text-center' : '');

/* Create the hr report shell */
export default function HrReportShell({
  title,
  description,
  icon: Icon,
  fileName,
  orientation,
  meta,
  filters,
  stats,
  columns,
  rows,
  footer,
  loading,
  error,
  emptyText,
  resetKey,
}: Props) {
  const location = useLocation();
  const { can } = usePermissions();
  const pagePath = matchCatalogPath(location.pathname) ?? location.pathname;
  const canExport = can(pagePath, 'export');

  /* Create the page */
  const [page, setPage] = useState(1);
  /* Create the page size */
  const [pageSize, setPageSize] = useState(20);

  /* Create the use effect */
  useEffect(() => {
    setPage(1);
  }, [resetKey]);

  /* Create the page rows */
  const pageRows = useMemo(() => rows.slice((page - 1) * pageSize, page * pageSize), [rows, page, pageSize]);

  /* Create the export rows */
  const exportRows = (kind: 'pdf' | 'excel') =>
    runExport(kind, {
      title,
      fileName,
      orientation,
      meta,
      columns: [{ header: 'S.No' }, ...columns],
      rows: rows.map((row, index) => [index + 1, ...row]),
      footer: footer ? ['', ...footer] : undefined,
    });

  return (
    <div className="emp-list-page att-page hr-page">
      <PageHeader
        title={title}
        description={description}
        icon={Icon}
        actions={canExport ? <ExportButtons disabled={loading || rows.length === 0} onExport={exportRows} /> : null}
      />
      <ReportCard title={title} subtitle={`${rows.length} record(s)`} icon={Icon}>
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-2 align-items-end hr-filters">{filters}</div>
        {stats.length > 0 ? (
          <div className="rpt-stats">
            {stats.map((stat) => (
              <ReportStat key={stat.label} label={stat.label} value={stat.value} tone={stat.tone} />
            ))}
          </div>
        ) : null}
        <div className="rpt-table-wrap">
          <table className="table rpt-table align-middle text-nowrap">
            <thead>
              <tr>
                <th>S.No</th>
                {columns.map((column) => (
                  <th key={column.header} className={alignClass(column.align)}>
                    {column.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <ReportTableState colSpan={columns.length + 1} loading={loading} empty={rows.length === 0} emptyText={emptyText} />
              {!loading
                ? pageRows.map((row, index) => (
                    <tr key={(page - 1) * pageSize + index}>
                      <td>{(page - 1) * pageSize + index + 1}</td>
                      {row.map((cell, cellIndex) => (
                        <td key={cellIndex} className={alignClass(columns[cellIndex]?.align)}>
                          {cell === ''
                            ? '—'
                            : /status/i.test(columns[cellIndex]?.header ?? '') && typeof cell === 'string'
                              ? <StatusBadge>{cell}</StatusBadge>
                              : cell}
                        </td>
                      ))}
                    </tr>
                  ))
                : null}
            </tbody>
            {footer && !loading && rows.length > 0 ? (
              <tfoot>
                <tr className="fw-semibold">
                  <td />
                  {footer.map((cell, index) => (
                    <td key={index} className={alignClass(columns[index]?.align)}>
                      {cell}
                    </td>
                  ))}
                </tr>
              </tfoot>
            ) : null}
          </table>
        </div>
        <SecurityPager
          page={page}
          pageSize={pageSize}
          total={rows.length}
          loading={loading}
          onPage={setPage}
          onPageSize={(size) => {
            setPageSize(size);
            setPage(1);
          }}
        />
      </ReportCard>
    </div>
  );
}
