/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the reallotment register page for the reports removal members.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Repeat, SlidersHorizontal, UserCheck } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  removalReportApi,
  type ReallotmentRow,
  type RemovalReportLookups,
} from '../../../services/removalReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import {
  exportReportExcel, sendReportWhatsApp,
  exportReportPdf,
  type ReportExportInput,
} from '../enrollments/reportExport';
import {
  formatDate,
  ReportActions,
  ReportCard,
  ReportPlaceholder,
  ReportSignatures,
  ReportStat,
  ReportTableState,
} from '../enrollments/reportShared';

const PAGE_PATH = '/reports/removal-members/reallotment-register';

/*
 * This function is used to define the ReallotmentRegisterPage type.
*/
export default function ReallotmentRegisterPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<RemovalReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [dateRange, setDateRange] = useState('Current Year');
  const [rows, setRows] = useState<ReallotmentRow[]>([]);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const data = await removalReportApi.lookups();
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
  const groupCount = useMemo(() => new Set(rows.map((r) => r.groupName)).size, [rows]);
  const agentCount = useMemo(
    () => new Set(rows.map((r) => r.agentName).filter(Boolean)).size,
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
      const result = await removalReportApi.reallotmentRegister({
        branchId: Number(branchId),
        dateRange,
      });
      setRows(result.data ?? []);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate reallotment register.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: 'Reallotment Register',
    fileName: `reallotment-register-${branchName || branchId}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Date Range', dateRange],
    ],
    columns: [
      { header: 'Reallotted Date' },
      { header: 'Cancel Date' },
      { header: 'Enrol Date' },
      { header: 'Group' },
      { header: 'Chit No' },
      { header: 'Subscriber' },
      { header: 'Agent' },
    ],
    rows: rows.map((row) => [
      formatDate(row.reAllottedDate),
      formatDate(row.cancelDate),
      formatDate(row.enrolDate),
      row.groupName,
      row.chitNo,
      row.subscriberName,
      row.agentName,
    ]),
    orientation: 'portrait',
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Re allotment Register"
        description="Tickets of removed members that were re-allotted to new subscribers."
        icon={Repeat}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch and period, then generate the reallotment register."
        icon={SlidersHorizontal}
        className="d-print-none"
      >
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-3">
          <div className="col-lg-4 col-md-6">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Branch
            </label>
            <select className="form-select" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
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
            <select className="form-select" value={dateRange} onChange={(e) => setDateRange(e.target.value)}>
              {(lookups?.dateRanges ?? ['Current Year']).map((item) => (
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
          title="Reallotment Register"
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · {dateRange}
            </>
          }
          icon={UserCheck}
        >
          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Reallotments" value={rows.length} tone="primary" />
              <ReportStat label="Groups" value={groupCount} />
              <ReportStat label="Agents" value={agentCount} />
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="is-center">S.No</th>
                  <th>Reallotted Date</th>
                  <th>Cancel Date</th>
                  <th>Enrol Date</th>
                  <th>Group</th>
                  <th>Chit No</th>
                  <th>Subscriber</th>
                  <th>Agent</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={8}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No reallotments found for the selected filters."
                />
                {!loading &&
                  rows.map((row, idx) => (
                    <tr key={`${row.groupName}-${row.chitNo}-${idx}`}>
                      <td className="is-center">{idx + 1}</td>
                      <td className="fw-semibold">{formatDate(row.reAllottedDate)}</td>
                      <td>{formatDate(row.cancelDate)}</td>
                      <td>{formatDate(row.enrolDate)}</td>
                      <td>{row.groupName}</td>
                      <td className="fw-semibold">{row.chitNo}</td>
                      <td>{row.subscriberName}</td>
                      <td>{row.agentName || '—'}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and date range above, then click Generate to view the reallotment register." />
      )}
    </div>
  );
}
