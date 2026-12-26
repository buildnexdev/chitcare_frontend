/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the removal member list page for the reports removal members.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SlidersHorizontal, UserMinus, UsersRound } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  removalReportApi,
  type RemovalMemberListRow,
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
  money,
  ReportActions,
  ReportCard,
  ReportPlaceholder,
  ReportSignatures,
  ReportStat,
  ReportTableState,
} from '../enrollments/reportShared';

const PAGE_PATH = '/reports/removal-members/removal-member-list';

/*
 * This function is used to define the RemovalMemberListPage type.
*/
export default function RemovalMemberListPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<RemovalReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [reportOrder, setReportOrder] = useState('Group');
  const [dateRange, setDateRange] = useState('Current Year');
  const [rows, setRows] = useState<RemovalMemberListRow[]>([]);
  const [paidTotal, setPaidTotal] = useState(0);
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

  const generate = async () => {
    setError(null);
    if (!branchId) {
      setError('Branch is required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await removalReportApi.memberList({
        branchId: Number(branchId),
        reportOrder,
        dateRange,
      });
      setRows(result.data ?? []);
      setPaidTotal(result.totals?.paid ?? 0);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate removal member list.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: 'Removal Member List',
    fileName: `removal-member-list-${branchName || branchId}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Report Order', reportOrder],
      ['Date Range', dateRange],
    ],
    columns: [
      { header: 'Group' },
      { header: 'Chit No' },
      { header: 'Enrol Date' },
      { header: 'Cancel Date' },
      { header: 'Subscriber' },
      { header: 'Agent' },
      { header: 'Paid', align: 'right' },
      { header: 'Authorized By' },
      { header: 'Reason' },
    ],
    rows: rows.map((row) => [
      row.groupName,
      row.chitNo,
      formatDate(row.enrolDate),
      formatDate(row.cancelDate),
      row.subscriberName,
      row.agentName,
      money(row.paid),
      row.authorize,
      row.reason,
    ]),
    footer: ['Total', '', '', '', '', '', money(paidTotal), '', ''],
    orientation: 'landscape',
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Removal Member List"
        description="Members removed from chit groups with cancel date, amount paid and reason."
        icon={UserMinus}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch, order and period, then generate the removal list."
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
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Report Order
            </label>
            <select className="form-select" value={reportOrder} onChange={(e) => setReportOrder(e.target.value)}>
              {(lookups?.reportOrders ?? ['Group']).map((item) => (
                <option key={item} value={item}>
                  {item}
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
          title="Removal Member List"
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · {reportOrder} order · {dateRange}
            </>
          }
          icon={UsersRound}
        >
          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Removed Members" value={rows.length} />
              <ReportStat label="Groups" value={groupCount} />
              <ReportStat label="Total Paid" value={money(paidTotal)} tone="primary" />
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="is-center">S.No</th>
                  <th>Group</th>
                  <th>Chit No</th>
                  <th>Enrol Date</th>
                  <th>Cancel Date</th>
                  <th>Subscriber</th>
                  <th>Agent</th>
                  <th className="text-end">Paid</th>
                  <th>Authorized By</th>
                  <th>Reason</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={10}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No removed members found for the selected filters."
                />
                {!loading &&
                  rows.map((row, idx) => (
                    <tr key={`${row.groupName}-${row.chitNo}-${idx}`}>
                      <td className="is-center">{idx + 1}</td>
                      <td>{row.groupName}</td>
                      <td className="fw-semibold">{row.chitNo}</td>
                      <td>{formatDate(row.enrolDate)}</td>
                      <td>{formatDate(row.cancelDate)}</td>
                      <td>{row.subscriberName}</td>
                      <td>{row.agentName || '—'}</td>
                      <td className="text-end fw-semibold">{money(row.paid)}</td>
                      <td>{row.authorize || '—'}</td>
                      <td style={{ maxWidth: 220, whiteSpace: 'normal' }}>{row.reason || '—'}</td>
                    </tr>
                  ))}
              </tbody>
              {!loading && rows.length > 0 ? (
                <tfoot>
                  <tr>
                    <td></td>
                    <td colSpan={7}>Total</td>
                    <td className="text-end">{money(paidTotal)}</td>
                    <td colSpan={3} />
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and options above, then click Generate to view the removal member list." />
      )}
    </div>
  );
}
