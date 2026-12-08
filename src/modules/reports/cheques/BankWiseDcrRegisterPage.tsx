import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  chequeReportApi,
  type BankWiseDcrRow,
  type ChequeReportLookups,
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

const PAGE_PATH = '/reports/cheques/bank-wise-dcr-register';

export default function BankWiseDcrRegisterPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<ChequeReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [bankId, setBankId] = useState('');
  const [dateRange, setDateRange] = useState('Current Year');
  const [groups, setGroups] = useState<
    Array<{ date: string; rows: BankWiseDcrRow[]; subtotal: number }>
  >([]);
  const [total, setTotal] = useState(0);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const data = await chequeReportApi.lookups();
        setLookups(data);
        if (data.branches[0]) setBranchId(String(data.branches[0].branchId));
        if (data.banks[0]) setBankId(String(data.banks[0].bankId));
      } catch {
        setLookups(null);
      }
    })();
  }, []);

  const generate = async () => {
    setError(null);
    if (!branchId || !bankId) {
      setError('Branch and Bank Name are required.');
      return;
    }
    const bank = (lookups?.banks ?? []).find((b) => String(b.bankId) === bankId);
    setLoading(true);
    setGenerated(true);
    try {
      const result = await chequeReportApi.bankWiseDcr({
        branchId: Number(branchId),
        bankId: Number(bankId),
        bankName: bank?.bankName,
        dateRange,
      });
      setGroups(result.groups ?? []);
      setTotal(result.total ?? 0);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate bank wise DCR register.'));
      setGroups([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Bank Wise DCR Register"
        description="Reports → Cheques → Bank wise DCR Register"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard title="Bankwise Cheques/D.D's Collection Register">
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
              <span className="text-danger">*</span> Bank Name
            </label>
            <select
              className="form-select"
              value={bankId}
              onChange={(e) => setBankId(e.target.value)}
            >
              <option value="">Select</option>
              {(lookups?.banks ?? []).map((b) => (
                <option key={b.bankId} value={b.bankId}>
                  {b.bankShortName ? `${b.bankShortName} (${b.bankName})` : b.bankName}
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
        <ReportCard title="Bankwise Cheques/D.D's Collection Register">
          <div className="table-responsive">
            <table className="table table-bordered table-sm align-middle mb-0">
              <thead className="table-primary">
                <tr>
                  <th rowSpan={2}>Receipt Number</th>
                  <th rowSpan={2}>Chit Reference</th>
                  <th rowSpan={2}>Subscriber Name</th>
                  <th rowSpan={2} className="text-end">
                    Receipt Amount
                  </th>
                  <th rowSpan={2}>Cheque No.</th>
                  <th colSpan={3} className="text-center">
                    Cheque Information
                  </th>
                  <th rowSpan={2}>Reasons</th>
                </tr>
                <tr>
                  <th>Date</th>
                  <th>Dep. Date</th>
                  <th>Return Date</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={9} className="text-center py-3">
                      <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
                    </td>
                  </tr>
                ) : groups.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="text-center text-muted py-3">
                      No records found.
                    </td>
                  </tr>
                ) : (
                  groups.flatMap((group) => [
                    <tr key={`date-${group.date}`} className="table-light fw-semibold">
                      <td colSpan={9}>{formatDate(group.date)}</td>
                    </tr>,
                    ...group.rows.map((row, idx) => (
                      <tr key={`${group.date}-${row.receiptNumber}-${idx}`}>
                        <td>{row.receiptNumber}</td>
                        <td>{row.chitReference}</td>
                        <td>{row.subscriberName}</td>
                        <td className="text-end">{money(row.receiptAmount)}</td>
                        <td>{row.chequeNo}</td>
                        <td>{formatDate(row.chequeDate)}</td>
                        <td>{formatDate(row.depDate)}</td>
                        <td>{formatDate(row.returnDate)}</td>
                        <td>{row.reasons}</td>
                      </tr>
                    )),
                  ])
                )}
              </tbody>
              {groups.length > 0 ? (
                <tfoot>
                  <tr className="fw-semibold">
                    <td colSpan={3}>Total</td>
                    <td className="text-end">{money(total)}</td>
                    <td colSpan={5} />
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
