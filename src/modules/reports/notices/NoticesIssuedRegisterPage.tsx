/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the notices issued register page for the reports notices.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpenCheck, FileText, SlidersHorizontal } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { noticeReportApi, type NoticeReportLookups } from '../../../services/noticeReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import { exportReportExcel, sendReportWhatsApp, exportReportPdf, type ReportExportInput } from '../enrollments/reportExport';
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

const PAGE_PATH = '/reports/notices/notices-issued-register';

/*
 * This function is used to define the Row type.
*/
type Row = {
  sno: number;
  chargeName: string;
  noticeDate: string | null;
  chitReference: string;
  subscriberName: string;
  chargeValue: number;
};

/*
 * This function is used to define the NoticesIssuedRegisterPage type.
*/
export default function NoticesIssuedRegisterPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<NoticeReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [penalty, setPenalty] = useState('All');
  const [dateRange, setDateRange] = useState('Current Year');
  const [penalties, setPenalties] = useState(['All', 'Bank Charge', 'Inc Charge', 'PRL', 'UCPL', 'MRCL']);
  const [rows, setRows] = useState<Row[]>([]);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void noticeReportApi
      .lookups()
      .then((data) => {
        setLookups(data);
        if (data.branches[0]) setBranchId(String(data.branches[0].branchId));
      })
      .catch(() => setLookups(null));
  }, []);

  const branchName = useMemo(
    () => lookups?.branches.find((b) => String(b.branchId) === branchId)?.branchName ?? '',
    [lookups, branchId]
  );
  const total = useMemo(() => rows.reduce((n, r) => n + Number(r.chargeValue || 0), 0), [rows]);
  const subscriberCount = useMemo(() => new Set(rows.map((r) => r.chitReference)).size, [rows]);

  const generate = async () => {
    setError(null);
    if (!branchId) {
      setError('Branch is required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await noticeReportApi.noticesIssuedRegister({
        branchId: Number(branchId),
        penalty,
        dateRange,
      });
      setRows(result.data ?? []);
      if (result.penalties?.length) setPenalties(result.penalties);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate notices issued register.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const penaltyLabel = penalty === 'All' ? 'All penalties' : penalty;

  const exportInput = (): ReportExportInput => ({
    title: 'Notices Issued Register',
    fileName: `notices-issued-register-${branchName || branchId}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Penalty', penaltyLabel],
      ['Date Range', dateRange],
    ],
    columns: [
      { header: 'S.No' },
      { header: 'Charge Name' },
      { header: 'Notice Date' },
      { header: 'Chit Reference' },
      { header: 'Subscriber Name' },
      { header: 'Charge Value', align: 'right' },
    ],
    rows: rows.map((row) => [
      row.sno,
      row.chargeName,
      formatDate(row.noticeDate),
      row.chitReference,
      row.subscriberName,
      money(row.chargeValue),
    ]),
    footer: ['Total', '', '', '', '', money(total)],
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Notices Issued Register"
        description="Subscriber-wise register of every notice issued and the charge levied."
        icon={BookOpenCheck}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch, penalty type and period, then generate the register."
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
            <label className="form-label small mb-1">Penalty</label>
            <select className="form-select" value={penalty} onChange={(e) => setPenalty(e.target.value)}>
              {penalties.map((item) => (
                <option key={item} value={item}>
                  {item === 'All' ? 'All penalties' : item}
                </option>
              ))}
            </select>
          </div>
          <div className="col-lg-4 col-md-6">
            <label className="form-label small mb-1">Date Range</label>
            <select className="form-select" value={dateRange} onChange={(e) => setDateRange(e.target.value)}>
              {['All', 'Current Month', 'Current Year'].map((item) => (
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
          title="Notice Issued Register"
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · {penaltyLabel} · {dateRange}
            </>
          }
          icon={FileText}
        >
          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Notices" value={rows.length} />
              <ReportStat label="Subscribers" value={subscriberCount} />
              <ReportStat label="Total Charges" value={money(total)} tone="success" />
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th style={{ width: 70 }}>S.No</th>
                  <th>Charge Name</th>
                  <th>Notice Date</th>
                  <th>Chit Reference</th>
                  <th>Subscriber Name</th>
                  <th className="text-end">Charge Value</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={6}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No notices issued for the selected filters."
                />
                {!loading &&
                  rows.map((row) => (
                    <tr key={`${row.sno}-${row.chitReference}`}>
                      <td>{row.sno}</td>
                      <td>
                        <span className="rpt-pill">{row.chargeName}</span>
                      </td>
                      <td>{formatDate(row.noticeDate)}</td>
                      <td className="fw-semibold">{row.chitReference}</td>
                      <td>{row.subscriberName}</td>
                      <td className="text-end fw-semibold">{money(row.chargeValue)}</td>
                    </tr>
                  ))}
              </tbody>
              {!loading && rows.length > 0 ? (
                <tfoot>
                  <tr>
                    <td colSpan={5}>Total</td>
                    <td className="text-end">{money(total)}</td>
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch, penalty and period above, then click Generate to view the notices issued register." />
      )}
    </div>
  );
}
