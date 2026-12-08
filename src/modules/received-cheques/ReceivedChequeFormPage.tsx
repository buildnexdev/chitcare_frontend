import { RotateCcw, Save, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { PageHeader } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import {
  CHEQUE_STATUSES,
  receivedChequeApi,
  type ReceivedChequeLookup,
} from '../../services/receivedChequeService';
import '../../styles/employee-form.css';
import '../../styles/member-receipt.css';

const LIST_PATH = '/transactions/members/received-cheques-list';

const money = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '0.00'
    : Number(value).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

export default function ReceivedChequeFormPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [branchId, setBranchId] = useState(searchParams.get('branchId') || '');
  const [chequeNumber, setChequeNumber] = useState(searchParams.get('chequeNumber') || '');
  const [lookup, setLookup] = useState<ReceivedChequeLookup | null>(null);
  const [status, setStatus] = useState('Deposited');
  const [statusDate, setStatusDate] = useState(new Date().toISOString().slice(0, 10));
  const [bankCharges, setBankCharges] = useState('0');
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loadLookups = useCallback(async () => {
    try {
      const branchResult = await branchApi.list({ page: 1, pageSize: 200 });
      setBranches(branchResult.data);
    } catch {
      setBranches([]);
    }
  }, []);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    if (searchParams.get('branchId') && searchParams.get('chequeNumber')) {
      void handleView(
        searchParams.get('branchId') || '',
        searchParams.get('chequeNumber') || ''
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyLookup = (data: ReceivedChequeLookup) => {
    setLookup(data);
    setStatus(data.status || 'Deposited');
    setStatusDate(
      data.statusDate || data.depositedDate || new Date().toISOString().slice(0, 10)
    );
    setBankCharges(String(data.bankCharges ?? 0));
  };

  const handleView = async (overrideBranchId?: string, overrideCheque?: string) => {
    const selectedBranch = overrideBranchId ?? branchId;
    const selectedCheque = (overrideCheque ?? chequeNumber).trim();
    setError(null);
    setSuccessMessage(null);
    if (!selectedBranch) {
      setError('Branch is required.');
      return;
    }
    if (!selectedCheque) {
      setError('Cheque number is required.');
      return;
    }
    setLoading(true);
    try {
      const data = await receivedChequeApi.lookup(Number(selectedBranch), selectedCheque);
      setBranchId(String(data.branchId));
      setChequeNumber(data.chequeNumber);
      applyLookup(data);
    } catch (err: unknown) {
      setLookup(null);
      setError(getApiMessage(err, 'Unable to load cheque details.'));
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async () => {
    if (!lookup) return;
    setBusy(true);
    setError(null);
    setSuccessMessage(null);
    try {
      await receivedChequeApi.update({
        branchId: lookup.branchId,
        chequeNumber: lookup.chequeNumber,
        status,
        statusDate,
        bankCharges: Number(bankCharges || 0),
      });
      setSuccessMessage('cheque updated successfully.');
      const data = await receivedChequeApi.lookup(lookup.branchId, lookup.chequeNumber);
      applyLookup(data);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to update cheque.'));
    } finally {
      setBusy(false);
    }
  };

  const handleSetPrev = async () => {
    if (!lookup) return;
    setBusy(true);
    setError(null);
    setSuccessMessage(null);
    try {
      await receivedChequeApi.setPrev({
        branchId: lookup.branchId,
        chequeNumber: lookup.chequeNumber,
      });
      setSuccessMessage('Cheque set to previous position.');
      const data = await receivedChequeApi.lookup(lookup.branchId, lookup.chequeNumber);
      applyLookup(data);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to set previous position.'));
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = () => {
    setLookup(null);
    setChequeNumber('');
    setStatus('Deposited');
    setStatusDate(new Date().toISOString().slice(0, 10));
    setBankCharges('0');
    setError(null);
    setSuccessMessage(null);
  };

  return (
    <div className="emp-page member-receipt-page">
      <PageHeader
        title="Cheque Management"
        description="Transactions → Members → Received Cheques"
      />

      {error ? <div className="alert alert-danger py-2">{error}</div> : null}
      {successMessage ? <div className="alert alert-success py-2">{successMessage}</div> : null}

      <div className="member-receipt-panel mb-3">
        <h6 className="member-receipt-panel-title">Cheque Management</h6>
        <div className="row g-2 align-items-end">
          <div className="col-12 col-md-4">
            <label className="form-label">
              Branch Name <span className="text-danger">*</span>
            </label>
            <select
              className="form-select"
              value={branchId}
              onChange={(event) => setBranchId(event.target.value)}
            >
              <option value="">Select</option>
              {branches.map((branch) => (
                <option key={branch.branchID} value={String(branch.branchID)}>
                  {branch.branchName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-12 col-md-4">
            <label className="form-label">
              Cheque No <span className="text-danger">*</span>
            </label>
            <input
              className="form-control"
              value={chequeNumber}
              onChange={(event) => setChequeNumber(event.target.value)}
            />
          </div>
          <div className="col-md-auto">
            <button
              type="button"
              className="btn btn-success"
              disabled={loading}
              onClick={() => void handleView()}
            >
              {loading ? 'Loading…' : 'View'}
            </button>
          </div>
        </div>
      </div>

      {lookup ? (
        <>
          <div className="member-receipt-panel mb-3">
            <h6 className="member-receipt-panel-title">Receipt Details</h6>
            <div className="row g-2 small text-danger mb-3">
              <div className="col-6 col-md-4">
                <strong className="text-dark d-block">Cheque No</strong>
                {lookup.chequeNumber}
              </div>
              <div className="col-6 col-md-4">
                <strong className="text-dark d-block">Cheque Date</strong>
                {formatDate(lookup.chequeDate)}
              </div>
              <div className="col-6 col-md-4">
                <strong className="text-dark d-block">Bank</strong>
                {lookup.chequeBank || '—'}
              </div>
              <div className="col-6 col-md-4">
                <strong className="text-dark d-block">Place</strong>
                {lookup.chequePlace || '—'}
              </div>
              <div className="col-6 col-md-4">
                <strong className="text-dark d-block">Status</strong>
                {lookup.status || 'Pending'}
              </div>
              <div className="col-6 col-md-4">
                <strong className="text-dark d-block">Deposited Date</strong>
                {formatDate(lookup.depositedDate)}
              </div>
            </div>

            <div className="table-responsive">
              <table className="table table-sm table-bordered align-middle mb-0">
                <thead className="table-primary">
                  <tr>
                    <th>Date</th>
                    <th>Rect.No</th>
                    <th>Chit Ref.</th>
                    <th className="text-end">Subscription</th>
                    <th className="text-end">Others</th>
                    <th className="text-end">Total Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {lookup.lines.map((line) => (
                    <tr key={line.receiptId}>
                      <td>{formatDate(line.receiptDate)}</td>
                      <td>{line.receiptNo || '—'}</td>
                      <td>{line.chitRef || '—'}</td>
                      <td className="text-end">{money(line.subscription)}</td>
                      <td className="text-end">{money(line.others)}</td>
                      <td className="text-end">{money(line.totalAmount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="member-receipt-panel mb-3">
            <h6 className="member-receipt-panel-title">Cheque Status</h6>
            <div className="row g-2 align-items-end">
              <div className="col-12 col-md-4">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                >
                  {CHEQUE_STATUSES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-12 col-md-4">
                <label className="form-label">Date</label>
                <input
                  type="date"
                  className="form-control"
                  value={statusDate}
                  onChange={(event) => setStatusDate(event.target.value)}
                />
              </div>
              <div className="col-12 col-md-4">
                <label className="form-label">Bank Charges</label>
                <input
                  className="form-control"
                  value={bankCharges}
                  onChange={(event) => setBankCharges(event.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="d-flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-primary d-inline-flex align-items-center gap-2"
              disabled={busy}
              onClick={() => void handleUpdate()}
            >
              <Save size={15} />
              Update
            </button>
            <button
              type="button"
              className="btn btn-outline-secondary d-inline-flex align-items-center gap-2"
              disabled={busy}
              onClick={handleCancel}
            >
              <X size={15} />
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-outline-warning d-inline-flex align-items-center gap-2"
              disabled={busy}
              onClick={() => void handleSetPrev()}
            >
              <RotateCcw size={15} />
              Set To Prev Position
            </button>
            <Link to={LIST_PATH} className="btn btn-outline-primary">
              Received Cheque List
            </Link>
          </div>
        </>
      ) : (
        <div className="text-muted small">
          Enter branch and cheque number, then click View.
          <div className="mt-2">
            <button
              type="button"
              className="btn btn-outline-primary btn-sm"
              onClick={() => navigate(LIST_PATH)}
            >
              Received Cheque List
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
