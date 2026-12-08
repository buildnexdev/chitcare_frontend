import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { accountsPostingApi } from '../../../services/accountsPostingService';
import { branchApi, type BranchRecord } from '../../../services/branchService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-form.css';
import '../../../styles/member-receipt.css';

const PAGE_PATH = '/settings/accounts-posting';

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

type PanelState = {
  branchId: string;
  month: string;
  year: string;
};

const currentYear = new Date().getFullYear();
const years = Array.from({ length: 12 }, (_, index) => String(currentYear - 5 + index));

const emptyPanel = (): PanelState => ({
  branchId: '',
  month: String(new Date().getMonth() + 1),
  year: String(currentYear),
});

export default function AccountsPostingPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);

  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [auction, setAuction] = useState<PanelState>(emptyPanel());
  const [petty, setPetty] = useState<PanelState>(emptyPanel());
  const [busy, setBusy] = useState<'Auction' | 'PettyCash' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadBranches = useCallback(async () => {
    try {
      const result = await branchApi.list({ page: 1, pageSize: 200 });
      setBranches(result.data);
    } catch {
      setBranches([]);
    }
  }, []);

  useEffect(() => {
    void loadBranches();
  }, [loadBranches]);

  const branchOptions = useMemo(
    () =>
      branches.map((branch) => (
        <option key={branch.branchID} value={String(branch.branchID)}>
          {branch.branchName}
        </option>
      )),
    [branches]
  );

  const postMonthly = async (panel: PanelState, postingType: 'Auction' | 'PettyCash') => {
    setError(null);
    setSuccess(null);
    if (!panel.branchId || !panel.month || !panel.year) {
      setError('Branch, month and year are required.');
      return;
    }
    setBusy(postingType);
    try {
      await accountsPostingApi.monthlyPost({
        branchId: Number(panel.branchId),
        month: Number(panel.month),
        year: Number(panel.year),
        postingType,
      });
      setSuccess(
        `${postingType === 'Auction' ? 'Auction' : 'Petty cash'} posting completed successfully.`
      );
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to post monthly accounts.'));
    } finally {
      setBusy(null);
    }
  };

  const renderPanel = (
    title: string,
    panel: PanelState,
    setPanel: (next: PanelState) => void,
    postingType: 'Auction' | 'PettyCash'
  ) => (
    <div className="member-receipt-panel mb-4">
      <h6 className="member-receipt-panel-title text-danger">{title}</h6>
      <div className="row g-3 align-items-end">
        <div className="col-12 col-md-4">
          <label className="form-label small mb-1">
            <span className="text-danger">*</span> Branch
          </label>
          <select
            className="form-select"
            value={panel.branchId}
            onChange={(event) => setPanel({ ...panel, branchId: event.target.value })}
          >
            <option value="">Select branch</option>
            {branchOptions}
          </select>
        </div>
        <div className="col-6 col-md-3">
          <label className="form-label small mb-1">
            <span className="text-danger">*</span> Month
          </label>
          <select
            className="form-select"
            value={panel.month}
            onChange={(event) => setPanel({ ...panel, month: event.target.value })}
          >
            {MONTHS.map((label, index) => (
              <option key={label} value={String(index + 1)}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="col-6 col-md-3">
          <label className="form-label small mb-1">
            <span className="text-danger">*</span> Year
          </label>
          <select
            className="form-select"
            value={panel.year}
            onChange={(event) => setPanel({ ...panel, year: event.target.value })}
          >
            {years.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </div>
        <div className="col-12 col-md-2">
          <button
            type="button"
            className="btn btn-primary w-100"
            disabled={busy === postingType}
            onClick={() => void postMonthly(panel, postingType)}
          >
            POST
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="emp-page member-receipt-page">
      <PageHeader
        title="Accounts Posting"
        description="Utilities → Accounts Posting"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      {error ? <div className="alert alert-danger py-2">{error}</div> : null}
      {success ? <div className="alert alert-success py-2">{success}</div> : null}

      {renderPanel(
        'Monthly Accounts Posting (Auctions)',
        auction,
        setAuction,
        'Auction'
      )}
      {renderPanel(
        'Monthly Accounts Posting (Petty Cash)',
        petty,
        setPetty,
        'PettyCash'
      )}

      <div className="d-flex justify-content-end">
        <button
          type="button"
          className="btn btn-outline-secondary"
          onClick={() => navigate(nav?.backTo || '/')}
        >
          Back
        </button>
      </div>
    </div>
  );
}
