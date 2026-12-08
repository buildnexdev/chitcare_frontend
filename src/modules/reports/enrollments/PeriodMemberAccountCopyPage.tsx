import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  enrollmentReportApi,
  type EnrollmentReportLookups,
  type PeriodAccountCopyRow,
} from '../../../services/enrollmentReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import {
  formatDate,
  money,
  ReportActions,
  ReportCard,
  ReportSignatures,
  todayIso,
} from './reportShared';

type Period = 'Daily' | 'Weekly';

type Props = {
  period: Period;
};

const paths: Record<Period, string> = {
  Daily: '/reports/enrolments/daily-member-account-copy',
  Weekly: '/reports/enrolments/weekly-member-account-copy',
};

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
  const cardTitle = period === 'Daily' ? 'Account Copy' : 'Weekly Account Copy';
  const resultTitle =
    period === 'Daily' ? 'Daily Members Account Copy' : 'Weekly Members Account Copy';

  return (
    <div className="emp-list-page">
      <PageHeader
        title={title}
        description={`Reports → Enrolments → ${title}`}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <ReportCard title={cardTitle}>
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}

        <div className="row g-3">
          <div className="col-md-6">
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
              <option value="">Select</option>
              {(lookups?.branches ?? []).map((b) => (
                <option key={b.branchId} value={b.branchId}>
                  {b.branchName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-6">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Group
            </label>
            <div className="d-flex gap-2">
              <select
                className="form-select"
                value={groupId}
                onChange={(e) => setGroupId(e.target.value)}
              >
                <option value="">Select</option>
                {branchGroups.map((g) => (
                  <option key={g.groupId} value={g.groupId}>
                    {g.groupCode}
                  </option>
                ))}
              </select>
              <input
                className="form-control"
                style={{ maxWidth: 100 }}
                value={ticketNumber}
                onChange={(e) => setTicketNumber(e.target.value)}
                placeholder="Ticket"
              />
            </div>
          </div>
          <div className="col-md-6">
            <label className="form-label small mb-1">Subscriber Name</label>
            <input
              className="form-control"
              value={subscriberName}
              onChange={(e) => setSubscriberName(e.target.value)}
              placeholder="Filled after generate"
            />
          </div>
          <div className="col-md-6">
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
        </div>

        <ReportActions
          generating={loading}
          onGenerate={() => void generate()}
          onBack={() => navigate(nav?.backTo || '/')}
          onMainMenu={() => navigate('/')}
        />
      </ReportCard>

      {generated ? (
        <ReportCard title={resultTitle}>
          {header ? (
            <div className="small mb-2">
              <div>
                <strong>CHIT REFERENCE:</strong> {header.chitReference}
              </div>
              <div>
                <strong>SUBSCRIBER NAME:</strong> {header.subscriberName}
              </div>
            </div>
          ) : null}

          <div className="table-responsive">
            <table className="table table-bordered table-sm align-middle mb-0">
              <thead className="table-primary">
                <tr>
                  <th>S.No</th>
                  <th>Rect_Date</th>
                  <th>Rec.No</th>
                  <th className="text-end">Amount Collection</th>
                  <th className="text-end">Amount Adjustment</th>
                  <th className="text-end">Balance Amount</th>
                  <th>Adjust Details</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="text-center py-3">
                      <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center text-muted py-3">
                      No records found.
                    </td>
                  </tr>
                ) : (
                  rows.map((row) => (
                    <tr key={`${row.recNo}-${row.sno}`}>
                      <td>{row.sno}</td>
                      <td>{formatDate(row.rectDate)}</td>
                      <td>{row.recNo}</td>
                      <td className="text-end">{money(row.amountCollection)}</td>
                      <td className="text-end">{money(row.amountAdjustment)}</td>
                      <td className="text-end">{money(row.balanceAmount)}</td>
                      <td>{row.adjustDetails || '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
              {rows.length > 0 ? (
                <tfoot>
                  <tr className="fw-semibold">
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
      ) : null}
    </div>
  );
}

export function DailyMemberAccountCopyPage() {
  return <PeriodMemberAccountCopyPage period="Daily" />;
}

export function WeeklyMemberAccountCopyPage() {
  return <PeriodMemberAccountCopyPage period="Weekly" />;
}
