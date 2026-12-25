/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the period member account copy page for the reports enrollments.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, CalendarRange, FileText, SlidersHorizontal } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  enrollmentReportApi,
  type EnrollmentReportLookups,
  type PeriodAccountCopyRow,
} from '../../../services/enrollmentReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import { exportReportExcel, sendReportWhatsApp, exportReportPdf, type ReportExportInput } from './reportExport';
import {
  formatDate,
  money,
  ReportActions,
  ReportCard,
  ReportDetails,
  ReportPlaceholder,
  ReportSignatures,
  ReportStat,
  ReportTableState,
  todayIso,
} from './reportShared';

/*
 * This function is used to define the Period type.
*/
type Period = 'Daily' | 'Weekly';

/*
 * This function is used to define the Props type.
*/
type Props = {
  period: Period;
};

const paths: Record<Period, string> = {
  Daily: '/reports/enrolments/daily-member-account-copy',
  Weekly: '/reports/enrolments/weekly-member-account-copy',
};

/*
 * This function is used to define the PeriodMemberAccountCopyPage type.
*/
export default function PeriodMemberAccountCopyPage({ period }: Props) {
  const pagePath = paths[period];
  const navigate = useNavigate();
  const nav = resolveBackNavigation(pagePath);

  const [lookups, setLookups] = useState<EnrollmentReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [groupId, setGroupId] = useState('');
  const [ticketNumber, setTicketNumber] = useState('');
  const [subscriberName, setSubscriberName] = useState('');
  const [uptoDate, setUptoDate] = useState(todayIso());
  const [rows, setRows] = useState<PeriodAccountCopyRow[]>([]);
  const [totals, setTotals] = useState({ amountCollection: 0, amountAdjustment: 0 });
  const [header, setHeader] = useState<{
    chitReference: string;
    subscriberName: string;
    chitType: string;
  } | null>(null);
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

  useEffect(() => {
    if (!branchId) return;
    void enrollmentReportApi
      .lookups(Number(branchId))
      .then(setLookups)
      .catch(() => undefined);
  }, [branchId]);

  const branchGroups = useMemo(
    () =>
      (lookups?.groups ?? []).filter(
        (g) =>
          String(g.branchId) === branchId &&
          (!g.chitType || g.chitType.toLowerCase() === period.toLowerCase())
      ),
    [lookups, branchId, period]
  );
  const branchName = useMemo(
    () => lookups?.branches.find((b) => String(b.branchId) === branchId)?.branchName ?? '',
    [lookups, branchId]
  );

  const generate = async () => {
    setError(null);
    if (!branchId || !groupId || !ticketNumber || !uptoDate) {
      setError('Branch, Group, Ticket number and Upto Date are required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const api =
        period === 'Daily'
          ? enrollmentReportApi.dailyMemberAccountCopy
          : enrollmentReportApi.weeklyMemberAccountCopy;
      const result = await api({
        branchId: Number(branchId),
        groupId: Number(groupId),
        ticketNumber,
        uptoDate,
      });
      setHeader(result.header);
      setRows(result.data ?? []);
      setTotals(result.totals ?? { amountCollection: 0, amountAdjustment: 0 });
      if (result.header?.subscriberName) {
        setSubscriberName(result.header.subscriberName);
      }
    } catch (err: unknown) {
      setError(getApiMessage(err, `Unable to generate ${period.toLowerCase()} member account copy.`));
      setRows([]);
      setHeader(null);
    } finally {
      setLoading(false);
    }
  };

  const title =
    period === 'Daily' ? 'Daily Member Account Copy' : 'Weekly Member Account Copy';
  const resultTitle =
    period === 'Daily' ? 'Daily Members Account Copy' : 'Weekly Members Account Copy';
  const balance = rows.length ? rows[rows.length - 1].balanceAmount : 0;

  const exportInput = (): ReportExportInput => ({
    title: resultTitle,
    fileName: `${period.toLowerCase()}-account-copy-${header?.chitReference || ticketNumber}-${uptoDate}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Chit Reference', header?.chitReference || '—'],
      ['Subscriber', header?.subscriberName || subscriberName || '—'],
      ['Upto', formatDate(uptoDate)],
    ],
    columns: [
      { header: 'S.No', align: 'right' },
      { header: 'Receipt Date' },
      { header: 'Receipt No' },
      { header: 'Amount Collection', align: 'right' },
      { header: 'Amount Adjustment', align: 'right' },
      { header: 'Balance Amount', align: 'right' },
      { header: 'Adjust Details' },
    ],
    rows: rows.map((row) => [
      row.sno,
      formatDate(row.rectDate),
      row.recNo,
      money(row.amountCollection),
      money(row.amountAdjustment),
      money(row.balanceAmount),
      row.adjustDetails || '',
    ]),
    footer: ['Total', '', '', money(totals.amountCollection), money(totals.amountAdjustment), '', ''],
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title={title}
        description={`${period} chit receipts and adjustments for a single member ticket.`}
        icon={period === 'Daily' ? CalendarDays : CalendarRange}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <ReportCard
        title="Report Filters"
        subtitle="Choose branch, group and ticket, then generate the account copy."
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
              onChange={(e) => {
                setBranchId(e.target.value);
                setGroupId('');
              }}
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
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Group
            </label>
            <select
              className="form-select"
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              disabled={Boolean(lookups) && branchGroups.length === 0}
            >
              <option value="">
                {lookups && branchGroups.length === 0
                  ? `No ${period.toLowerCase()} groups`
                  : 'Select group'}
              </option>
              {branchGroups.map((g) => (
                <option key={g.groupId} value={g.groupId}>
                  {g.groupCode}
                </option>
              ))}
            </select>
            {lookups && branchId && branchGroups.length === 0 ? (
              <div className="form-text text-warning-emphasis">
                This branch has no {period} chit groups. Create a group with chit type “{period}”
                to use this report.
              </div>
            ) : null}
          </div>
          <div className="col-lg-4 col-md-6">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Ticket Number
            </label>
            <input
              className="form-control"
              value={ticketNumber}
              onChange={(e) => setTicketNumber(e.target.value)}
              placeholder="e.g. 2"
            />
          </div>
          <div className="col-lg-4 col-md-6">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Upto Date
            </label>
            <input
              type="date"
              className="form-control"
              value={uptoDate}
              onChange={(e) => setUptoDate(e.target.value)}
            />
          </div>
          <div className="col-lg-8 col-md-12">
            <label className="form-label small mb-1">Subscriber Name</label>
            <input
              className="form-control"
              value={subscriberName}
              onChange={(e) => setSubscriberName(e.target.value)}
              placeholder="Filled automatically after generate"
            />
          </div>
        </div>

        <ReportActions
          generating={loading}
          canPrint={generated && !loading && rows.length > 0}
          onExportPdf={() => exportReportPdf({ ...exportInput(), orientation: 'portrait' })}
          onExportExcel={() => exportReportExcel(exportInput())}
          onSendWhatsApp={() => sendReportWhatsApp(exportInput())}
          onGenerate={() => void generate()}
          onBack={() => navigate(nav?.backTo || '/')}
          onMainMenu={() => navigate('/')}
        />
      </ReportCard>

      {generated ? (
        <ReportCard
          title={resultTitle}
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · Upto{' '}
              <strong>{formatDate(uptoDate)}</strong>
            </>
          }
          icon={FileText}
        >
          {header && !loading ? (
            <ReportDetails
              items={[
                ['Chit Reference', header.chitReference],
                ['Subscriber Name', header.subscriberName],
                ['Chit Type', header.chitType || period],
              ]}
            />
          ) : null}

          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Receipts" value={rows.length} />
              <ReportStat
                label="Amount Collected"
                value={money(totals.amountCollection)}
                tone="success"
              />
              <ReportStat
                label="Amount Adjusted"
                value={money(totals.amountAdjustment)}
                tone="primary"
              />
              <ReportStat label="Balance" value={money(balance)} tone="warning" />
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="text-end">S.No</th>
                  <th>Receipt Date</th>
                  <th>Receipt No</th>
                  <th className="text-end">Amount Collection</th>
                  <th className="text-end">Amount Adjustment</th>
                  <th className="text-end">Balance Amount</th>
                  <th>Adjust Details</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={7}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No receipts found for this ticket."
                />
                {!loading &&
                  rows.map((row) => (
                    <tr key={`${row.recNo}-${row.sno}`}>
                      <td className="text-end">{row.sno}</td>
                      <td>{formatDate(row.rectDate)}</td>
                      <td className="fw-semibold">{row.recNo}</td>
                      <td className="text-end">{money(row.amountCollection)}</td>
                      <td className="text-end">{money(row.amountAdjustment)}</td>
                      <td className="text-end">{money(row.balanceAmount)}</td>
                      <td>{row.adjustDetails || '—'}</td>
                    </tr>
                  ))}
              </tbody>
              {!loading && rows.length > 0 ? (
                <tfoot>
                  <tr>
                    <td colSpan={3}>Total</td>
                    <td className="text-end">{money(totals.amountCollection)}</td>
                    <td className="text-end">{money(totals.amountAdjustment)}</td>
                    <td colSpan={2} />
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder
          message={`Select the branch, group and ticket number above, then click Generate to view the ${period.toLowerCase()} account copy.`}
        />
      )}
    </div>
  );
}

/*
 * This function is used to define the DailyMemberAccountCopyPage type.
*/
export function DailyMemberAccountCopyPage() {
  return <PeriodMemberAccountCopyPage period="Daily" />;
}

/*
 * This function is used to define the WeeklyMemberAccountCopyPage type.
*/
export function WeeklyMemberAccountCopyPage() {
  return <PeriodMemberAccountCopyPage period="Weekly" />;
}
