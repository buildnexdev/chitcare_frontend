/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the minutes filling register page for the reports auctions.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileSignature, NotebookPen, SlidersHorizontal } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  auctionReportApi,
  type AuctionReportLookups,
  type MinutesFillingRow,
} from '../../../services/auctionReportService';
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

const PAGE_PATH = '/reports/auctions/minutes-filling-register';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const SIGNATURE_ROLES = ['Regn. Asst', 'Accountant', 'Br. Manager', 'D.M', 'A.G.M'];

/*
 * This function is used to define the MinutesFillingRegisterPage type.
*/
export default function MinutesFillingRegisterPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<AuctionReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [groupId, setGroupId] = useState('');
  const [month, setMonth] = useState(MONTHS[new Date().getMonth()]);
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [rows, setRows] = useState<MinutesFillingRow[]>([]);
  const [totals, setTotals] = useState({ chitAmount: 0, bidAmt: 0, bidPayable: 0 });
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const data = await auctionReportApi.lookups();
        setLookups(data);
        if (data.branches[0]) setBranchId(String(data.branches[0].branchId));
        if (data.months?.length) setMonth(data.months[new Date().getMonth()] || data.months[0]);
        if (data.years?.[0]) setYear(data.years[0]);
      } catch {
        setLookups(null);
      }
    })();
  }, []);

  useEffect(() => {
    if (!branchId) return;
    void auctionReportApi
      .lookups(Number(branchId))
      .then((data) => {
        setLookups(data);
        setGroupId('');
      })
      .catch(() => undefined);
  }, [branchId]);

  const branchGroups = useMemo(
    () => (lookups?.groups ?? []).filter((g) => String(g.branchId) === branchId),
    [lookups, branchId]
  );
  const branchName = useMemo(
    () => lookups?.branches.find((b) => String(b.branchId) === branchId)?.branchName ?? '',
    [lookups, branchId]
  );
  const groupCode = useMemo(
    () => branchGroups.find((g) => String(g.groupId) === groupId)?.groupCode ?? 'All groups',
    [branchGroups, groupId]
  );
  const yearOptions = lookups?.years?.length
    ? lookups.years
    : Array.from({ length: 12 }, (_, i) => String(new Date().getFullYear() - i));

  const generate = async () => {
    setError(null);
    if (!branchId) {
      setError('Branch is required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await auctionReportApi.minutesFillingRegister({
        branchId: Number(branchId),
        groupId: groupId ? Number(groupId) : undefined,
        month,
        year: Number(year),
      });
      setRows(result.data ?? []);
      setTotals(result.totals);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate minutes filling register.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: `Minutes Filling Register — ${month} ${year}`,
    fileName: `minutes-filling-register-${branchName || branchId}-${month}-${year}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Group', groupCode],
      ['Month', `${month} ${year}`],
    ],
    columns: [
      { header: 'Group' },
      { header: 'ByLaw No' },
      { header: 'Auction No' },
      { header: 'Chit No' },
      { header: 'Subscriber' },
      { header: 'Auction Date' },
      { header: 'Chit Amount', align: 'right' },
      { header: 'Bid Amt', align: 'right' },
      { header: 'Bid Payable', align: 'right' },
    ],
    rows: rows.map((row) => [
      row.groupName,
      row.blawNo,
      row.acnNo || '',
      row.chitNo,
      row.subName,
      formatDate(row.acnDate),
      money(row.chitAmount),
      money(row.bidAmt),
      money(row.bidPayable),
    ]),
    footer: [
      'Total',
      '',
      '',
      '',
      '',
      '',
      money(totals.chitAmount),
      money(totals.bidAmt),
      money(totals.bidPayable),
    ],
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Minutes Filling Register"
        description="Registered office minutes of auctions conducted during the month."
        icon={NotebookPen}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch, group and month, then generate the register."
        icon={SlidersHorizontal}
        className="d-print-none"
      >
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-3">
          <div className="col-lg-3 col-md-6">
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
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">Group</label>
            <select className="form-select" value={groupId} onChange={(e) => setGroupId(e.target.value)}>
              <option value="">All groups</option>
              {branchGroups.map((g) => (
                <option key={g.groupId} value={g.groupId}>
                  {g.groupCode}
                </option>
              ))}
            </select>
          </div>
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">Month</label>
            <select className="form-select" value={month} onChange={(e) => setMonth(e.target.value)}>
              {(lookups?.months?.length ? lookups.months : MONTHS).map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">Year</label>
            <select className="form-select" value={year} onChange={(e) => setYear(e.target.value)}>
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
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
          title={`Minutes Filling Register — ${month} ${year}`}
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · {groupCode}
            </>
          }
          icon={FileSignature}
        >
          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Auctions" value={rows.length} />
              <ReportStat label="Chit Value" value={money(totals.chitAmount)} />
              <ReportStat label="Bid Amount" value={money(totals.bidAmt)} tone="warning" />
              <ReportStat label="Bid Payable" value={money(totals.bidPayable)} tone="primary" />
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="is-center">S.No</th>
                  <th>Group</th>
                  <th>ByLaw No</th>
                  <th>Auction No</th>
                  <th>Chit No</th>
                  <th>Subscriber</th>
                  <th>Auction Date</th>
                  <th className="text-end">Chit Amount</th>
                  <th className="text-end">Bid Amt</th>
                  <th className="text-end">Bid Payable</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={10}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No auctions recorded for the selected month."
                />
                {!loading &&
                  rows.map((row, idx) => (
                    <tr key={`${row.groupName}-${row.acnNo}-${idx}`}>
                      <td className="is-center">{idx + 1}</td>
                      <td className="fw-semibold">{row.groupName}</td>
                      <td>{row.blawNo}</td>
                      <td>{row.acnNo || '—'}</td>
                      <td>{row.chitNo}</td>
                      <td>{row.subName}</td>
                      <td>{formatDate(row.acnDate)}</td>
                      <td className="text-end">{money(row.chitAmount)}</td>
                      <td className="text-end">{money(row.bidAmt)}</td>
                      <td className="text-end fw-semibold">{money(row.bidPayable)}</td>
                    </tr>
                  ))}
              </tbody>
              {!loading && rows.length > 0 ? (
                <tfoot>
                  <tr>
                    <td></td>
                    <td colSpan={7}>Total</td>
                    <td className="text-end">{money(totals.chitAmount)}</td>
                    <td className="text-end">{money(totals.bidAmt)}</td>
                    <td className="text-end">{money(totals.bidPayable)}</td>
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <ReportSignatures roles={SIGNATURE_ROLES} />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and month above, then click Generate to view the minutes filling register." />
      )}
    </div>
  );
}
