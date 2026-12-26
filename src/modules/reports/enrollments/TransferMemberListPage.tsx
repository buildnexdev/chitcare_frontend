/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the transfer member list page for the reports enrollments.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeftRight, ListChecks, SlidersHorizontal } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  enrollmentReportApi,
  type EnrollmentReportLookups,
  type TransferMemberRow,
} from '../../../services/enrollmentReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import { exportReportExcel, sendReportWhatsApp, exportReportPdf, type ReportExportInput } from './reportExport';
import {
  formatDate,
  ReportActions,
  ReportCard,
  ReportPlaceholder,
  ReportSignatures,
  ReportStat,
  ReportTableState,
} from './reportShared';

const PAGE_PATH = '/reports/enrolments/transfer-agent-member-list';

/*
 * This function is used to define the TransferMemberListPage type.
*/
export default function TransferMemberListPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);

  const [lookups, setLookups] = useState<EnrollmentReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [dateRange, setDateRange] = useState('Current Year');
  const [rows, setRows] = useState<TransferMemberRow[]>([]);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const data = await enrollmentReportApi.lookups();
        setLookups(data);
        if (data.branches[0]) setBranchId(String(data.branches[0].branchId));
      } catch {
        setLookups(null);
      }
    })();
  }, []);

  const branchName = useMemo(
    () => lookups?.branches.find((b) => String(b.branchId) === branchId)?.branchName ?? '',
    [lookups, branchId]
  );

  const agentsInvolved = useMemo(
    () =>
      new Set(rows.flatMap((r) => [r.oldAgent, r.newAgent]).filter((a): a is string => Boolean(a)))
        .size,
    [rows]
  );

  const generate = async () => {
    setError(null);
    if (!branchId) {
      setError('Branch is required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await enrollmentReportApi.transferMembers({
        branchId: Number(branchId),
        dateRange,
      });
      setRows(result.data ?? []);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate transfer member list.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: 'Transfer Member List',
    fileName: `transfer-member-list-${branchName || branchId}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Date Range', dateRange],
    ],
    columns: [
      { header: 'Chit Ref' },
      { header: 'Transferred From' },
      { header: 'Old Agent' },
      { header: 'Transferred To' },
      { header: 'New Agent' },
      { header: 'Date' },
    ],
    rows: rows.map((row) => [
      row.chitRef,
      row.transferredFrom,
      row.oldAgent || '',
      row.transferredTo,
      row.newAgent || '',
      formatDate(row.date),
    ]),
    orientation: 'portrait',
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Transfer Agent Member List"
        description="Members whose chits were transferred between subscribers or agents."
        icon={ArrowLeftRight}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <ReportCard
        title="Report Filters"
        subtitle="Choose branch and date range, then generate the list."
        icon={SlidersHorizontal}
        className="d-print-none"
      >
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}

        <div className="row g-3">
          <div className="col-lg-4 col-md-6">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Branch
            </label>
            <select
              className="form-select"
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
            >
              <option value="">Select branch</option>
              {(lookups?.branches ?? []).map((b) => (
                <option key={b.branchId} value={b.branchId}>
                  {b.branchName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-lg-4 col-md-6">
            <label className="form-label small mb-1">Date Range</label>
            <select
              className="form-select"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
            >
              {(lookups?.dateRanges ?? ['All', 'Current Month', 'Current Year']).map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
        </div>

        <ReportActions
          generating={loading}
          canPrint={generated && !loading && rows.length > 0}
          onExportPdf={() => exportReportPdf(exportInput())}
          onExportExcel={() => exportReportExcel(exportInput())}
          onSendWhatsApp={() => sendReportWhatsApp(exportInput())}
          onGenerate={() => void generate()}
          onBack={() => navigate(nav?.backTo || '/')}
          onMainMenu={() => navigate('/')}
        />
      </ReportCard>

      {generated ? (
        <ReportCard
          title="Transfer Member List"
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · {dateRange}
            </>
          }
          icon={ListChecks}
        >
          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Transfers" value={rows.length} tone="primary" />
              <ReportStat label="Agents Involved" value={agentsInvolved} />
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="is-center">S.No</th>
                  <th>Chit Ref</th>
                  <th>Transferred From</th>
                  <th>Old Agent</th>
                  <th>Transferred To</th>
                  <th>New Agent</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={7}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No transfers found for the selected filters."
                />
                {!loading &&
                  rows.map((row, idx) => (
                    <tr key={`${row.chitRef}-${idx}`}>
                      <td className="is-center">{idx + 1}</td>
                      <td className="fw-semibold">{row.chitRef}</td>
                      <td>{row.transferredFrom}</td>
                      <td>{row.oldAgent || '—'}</td>
                      <td>{row.transferredTo}</td>
                      <td>{row.newAgent || '—'}</td>
                      <td>{formatDate(row.date)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and date range above, then click Generate to view transferred members." />
      )}
    </div>
  );
}
