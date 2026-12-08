import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { newReportApi, type NewReportLookups } from '../../../services/newReportService';
import type { CompanyInfo } from '../../../services/accountReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import { CompanyReportHeader } from '../accounts/accountsReportShared';
import { formatDate, money, ReportActions, ReportCard, todayIso } from '../enrollments/reportShared';

const PAGE_PATH = '/reports/new-reports/advance-receipt-collection-register';

export default function AdvanceReceiptCollectionRegisterPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<NewReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [date, setDate] = useState(todayIso());
  const [reportOrder, setReportOrder] = useState('Receipts');
  const [collectionMode, setCollectionMode] = useState('ALL');
  const [company, setCompany] = useState<CompanyInfo | null>(null);
  const [branchName, setBranchName] = useState('');
  const [rows, setRows] = useState<
    Array<{
      sno: number;
      trNo: string;
      recNo: string;
      mode: string;
      subscriberName: string;
      cash: number;
      cheque: number;
      rtgsNeft: number;
      amount: number;
    }>
  >([]);
  const [totals, setTotals] = useState({ cash: 0, cheque: 0, rtgsNeft: 0, grand: 0 });
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void newReportApi.lookups().then(setLookups).catch(() => setLookups(null));
  }, []);

  const generate = async () => {
    setError(null);
    if (!branchId || !date) {
      setError('Branch and date are required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await newReportApi.advanceReceiptRegister({
        branchId: Number(branchId),
        date,
        reportOrder,
        collectionMode,
      });
      setCompany(result.company);
      setBranchName(result.branchName);
      setRows(result.data ?? []);
      setTotals(result.totals);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate register.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Advance Receipt Collection Register"
        description="Reports → New Reports → Advance Receipt Collection Register"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard title="Advance Receipt Collection Register">
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-3">
          <div className="col-md-3">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Branch
            </label>
            <select className="form-select" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
              <option value="">Select</option>
              {(lookups?.branches ?? []).map((b) => (
                <option key={b.branchId} value={b.branchId}>
                  {b.branchName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Date
            </label>
            <input type="date" className="form-control" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Report Order</label>
            <select className="form-select" value={reportOrder} onChange={(e) => setReportOrder(e.target.value)}>
              {(lookups?.reportOrders ?? ['Receipts', 'Subscriber', 'Tr No']).map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Collection Mode</label>
            <select
              className="form-select"
              value={collectionMode}
              onChange={(e) => setCollectionMode(e.target.value)}
            >
              {(lookups?.collectionModes ?? ['ALL', 'Cash', 'Cheque', 'RTGS/NEFT']).map((item) => (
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
        <ReportCard title="Advance Receipt Collection Register">
          <CompanyReportHeader
            company={company}
            title="Advance Receipt Collection Register"
            meta={`Branch: ${branchName} | Date: ${formatDate(date)}`}
          />
          {loading ? (
            <div className="ui-inline-loader" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
          ) : (
            <div className="table-responsive">
              <table className="table table-bordered table-sm mb-0">
                <thead>
                  <tr style={{ background: '#c5b3d9' }}>
                    <th>S.No</th>
                    <th>Tr No</th>
                    <th>Rec No</th>
                    <th>Mode</th>
                    <th>Subscriber</th>
                    <th className="text-end">Cash</th>
                    <th className="text-end">Cheque</th>
                    <th className="text-end">RTGS/NEFT</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length ? (
                    rows.map((row) => (
                      <tr key={row.sno}>
                        <td>{row.sno}</td>
                        <td>{row.trNo}</td>
                        <td>{row.recNo}</td>
                        <td>{row.mode}</td>
                        <td>{row.subscriberName}</td>
                        <td className="text-end">{row.cash ? money(row.cash) : ''}</td>
                        <td className="text-end">{row.cheque ? money(row.cheque) : ''}</td>
                        <td className="text-end">{row.rtgsNeft ? money(row.rtgsNeft) : ''}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={8} className="text-center text-muted">
                        No records found.
                      </td>
                    </tr>
                  )}
                </tbody>
                {rows.length ? (
                  <tfoot>
                    <tr className="fw-semibold">
                      <td colSpan={5} className="text-end">
                        Total
                      </td>
                      <td className="text-end">{money(totals.cash)}</td>
                      <td className="text-end">{money(totals.cheque)}</td>
                      <td className="text-end">{money(totals.rtgsNeft)}</td>
                    </tr>
                    <tr className="fw-semibold">
                      <td colSpan={5} className="text-end">
                        Grand Total
                      </td>
                      <td colSpan={3} className="text-end">
                        {money(totals.grand)}
                      </td>
                    </tr>
                  </tfoot>
                ) : null}
              </table>
            </div>
          )}
        </ReportCard>
      ) : null}
    </div>
  );
}