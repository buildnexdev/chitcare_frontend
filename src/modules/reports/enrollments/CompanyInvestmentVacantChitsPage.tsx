import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  enrollmentReportApi,
  type EnrollmentReportLookups,
  type VacantChitInvestmentRow,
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

const PAGE_PATH = '/reports/enrolments/company-investment-on-vacant-chits';

export default function CompanyInvestmentVacantChitsPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);

  const [lookups, setLookups] = useState<EnrollmentReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [date, setDate] = useState(todayIso());
  const [rows, setRows] = useState<VacantChitInvestmentRow[]>([]);
  const [totals, setTotals] = useState({
    memDirect: 0,
    memCancelled: 0,
    total: 0,
    totalInvestment: 0,
    dividend: 0,
    bidAmt: 0,
  });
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

  const generate = async () => {
    setError(null);
    if (!branchId || !date) {
      setError('Branch and Date are required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await enrollmentReportApi.companyInvestmentVacantChits({
        branchId: Number(branchId),
        date,
      });
      setRows(result.data ?? []);
      setTotals(
        result.totals ?? {
          memDirect: 0,
          memCancelled: 0,
          total: 0,
          totalInvestment: 0,
          dividend: 0,
          bidAmt: 0,
        }
      );
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate company investment report.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Company Investment on Vacant Chits"
        description="Reports → Enrolments → Company Investment on Vacant Chits"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <ReportCard title="Company Investment On Vacant Chits Report">
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}

        <div className="row g-3">
          <div className="col-md-4">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Branch
            </label>
            <select
              className="form-select"
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
            >
              <option value="">Select</option>
              {(lookups?.branches ?? []).map((b) => (
                <option key={b.branchId} value={b.branchId}>
                  {b.branchName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-4">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Date
            </label>
            <input
              type="date"
              className="form-control"
              value={date}
              onChange={(e) => setDate(e.target.value)}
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
        <ReportCard title={`Company Investment On Vacant Chits As On ${formatDate(date)}`}>
          <div className="small text-muted mb-2">
            Branch: <strong>{branchName || '—'}</strong> · Report Date:{' '}
            <strong>{formatDate(date)}</strong>
          </div>
          <div className="table-responsive">
            <table className="table table-bordered table-sm align-middle mb-0">
              <thead className="table-primary">
                <tr>
                  <th>Chit Group</th>
                  <th className="text-end">C.I</th>
                  <th>Vacant (Direct)</th>
                  <th className="text-end">Mem</th>
                  <th>Vacant (Cancelled)</th>
                  <th className="text-end">Mem</th>
                  <th className="text-end">Total</th>
                  <th>Chit Value</th>
                  <th className="text-end">Monthly Inst</th>
                  <th className="text-end">Invest On Each</th>
                  <th className="text-end">Total Investment</th>
                  <th className="text-end">Dividend</th>
                  <th className="text-end">Bid Amt</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={13} className="text-center py-3">
                      <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={13} className="text-center text-muted py-3">
                      No vacant chits found.
                    </td>
                  </tr>
                ) : (
                  rows.map((row) => (
                    <tr key={row.chitGroup}>
                      <td>{row.chitGroup}</td>
                      <td className="text-end">{row.currentInstallment}</td>
                      <td style={{ maxWidth: 220, whiteSpace: 'normal' }}>
                        {row.vacantDirect || '—'}
                      </td>
                      <td className="text-end">{row.memDirect}</td>
                      <td>{row.vacantCancelled || '0'}</td>
                      <td className="text-end">{row.memCancelled}</td>
                      <td className="text-end">{row.total}</td>
                      <td>{row.chitValue}</td>
                      <td className="text-end">{money(row.monthlyInst)}</td>
                      <td className="text-end">{money(row.investOnEach)}</td>
                      <td className="text-end">{money(row.totalInvestment)}</td>
                      <td className="text-end">{money(row.dividend)}</td>
                      <td className="text-end">{money(row.bidAmt)}</td>
                    </tr>
                  ))
                )}
              </tbody>
              {rows.length > 0 ? (
                <tfoot>
                  <tr className="fw-semibold">
                    <td colSpan={3}>Total</td>
                    <td className="text-end">{totals.memDirect}</td>
                    <td />
                    <td className="text-end">{totals.memCancelled}</td>
                    <td className="text-end">{totals.total}</td>
                    <td colSpan={3} />
                    <td className="text-end">{money(totals.totalInvestment)}</td>
                    <td className="text-end">{money(totals.dividend)}</td>
                    <td className="text-end">{money(totals.bidAmt)}</td>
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
