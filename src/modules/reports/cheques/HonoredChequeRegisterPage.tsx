import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  chequeReportApi,
  type ChequeReportLookups,
  type HonoredChequeRow,
} from '../../../services/chequeReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import {
  formatDate,
  money,
  ReportActions,
  ReportCard,
  ReportSignatures,
} from '../enrollments/reportShared';

const PAGE_PATH = '/reports/cheques/honored-cheque-register';

export default function HonoredChequeRegisterPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<ChequeReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [dateRange, setDateRange] = useState('Current Year');
  const [rows, setRows] = useState<HonoredChequeRow[]>([]);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const data = await chequeReportApi.lookups();
        setLookups(data);
        if (data.branches[0]) setBranchId(String(data.branches[0].branchId));
      } catch {
        setLookups(null);
      }
    })();
  }, []);

  const generate = async () => {
    setError(null);
    if (!branchId) {
      setError('Branch is required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await chequeReportApi.honoredRegister({
        branchId: Number(branchId),
        dateRange,
      });
      setRows(result.data ?? []);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate honored cheque register.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Honored Cheque Register"
        description="Reports → Cheques → Honored Cheque Register"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard title="Cheque Clearance Statement">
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
          onGenerate={() => void generate()}
          onBack={() => navigate(nav?.backTo || '/')}
          onMainMenu={() => navigate('/')}
        />
      </ReportCard>

      {generated ? (
        <ReportCard title="Cheque Clearance Statement">
          <div className="table-responsive">
            <table className="table table-bordered table-sm align-middle mb-0">
              <thead className="table-primary">
                <tr>
                  <th colSpan={2} className="text-center">
                    Receipts
                  </th>
                  <th rowSpan={2}>Chit Ref</th>
                  <th rowSpan={2} className="text-end">
                    Amount
                  </th>
                  <th rowSpan={2}>DepDate</th>
                  <th rowSpan={2}>HR Date</th>
                  <th rowSpan={2}>ChequeNo</th>
                  <th rowSpan={2}>Bank</th>
                  <th rowSpan={2}>Branch</th>
                </tr>
                <tr>
                  <th>ReceiptNo</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={9} className="text-center py-3">
                      <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="text-center text-muted py-3">
                      No records found.
                    </td>
                  </tr>
                ) : (
                  rows.map((row, idx) => (
                    <tr key={`${row.receiptNo}-${row.chequeNo}-${idx}`}>
                      <td>{row.receiptNo}</td>
                      <td>{formatDate(row.receiptDate)}</td>
                      <td>{row.chitRef}</td>
                      <td className="text-end">{money(row.amount)}</td>
                      <td>{formatDate(row.depDate)}</td>
                      <td>{formatDate(row.hrDate)}</td>
                      <td>{row.chequeNo}</td>
                      <td>{row.bank}</td>
                      <td>{row.branch}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : null}
    </div>
  );
}
