/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the wrong posting page for the utilities.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import {
  Building2,
  CheckCheck,
  Eye,
  FileWarning,
  Info,
  ListChecks,
  RotateCcw,
  X,
} from 'lucide-react';
import { useEffect, useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
import {
  MasterFieldError,
  MasterFormShell,
  MasterSection,
  ReqLabel,
} from '../../components/masters/MasterForm';
import { ConfirmDialog, LoadingSpinner, notifyError, notifySuccess } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { wrongPostingApi, type WrongPostingRecord } from '../../services/wrongPostingService';
import { resolveBackNavigation } from '../../utils/backNavigation';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import './utilityTools.css';

const PAGE_PATH = '/utilities/wrong-postings';

/*
 * This function is used to define the money type.
*/
const money = (value: number) =>
  Number(value || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

/*
 * This function is used to define the difference type.
*/
const difference = (row: WrongPostingRecord) => Math.abs(row.creditAmount - row.debitAmount);

/*
 * This function is used to define the Values type.
*/
type Values = { branchId: string };

const schema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
});

/*
 * This function is used to define the WrongPostingPage type.
*/
export default function WrongPostingPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const backTo = nav?.backTo || '/';

  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [viewedBranchId, setViewedBranchId] = useState('');
  const [records, setRecords] = useState<WrongPostingRecord[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [lastResult, setLastResult] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const result = await branchApi.list({ page: 1, pageSize: 200 });
        setBranches(result.data);
      } catch {
        setBranches([]);
      }
    })();
  }, []);

  const loadRecords = async (branchId: string) => {
    setLoadError(null);
    setLoading(true);
    setViewedBranchId(branchId);
    try {
      const result = await wrongPostingApi.list(Number(branchId));
      setRecords(result.data ?? []);
      setSelectedIds([]);
    } catch (err: unknown) {
      setLoadError(getApiMessage(err, 'Unable to load wrong postings.'));
      setRecords([]);
    } finally {
      setLoading(false);
    }
  };

  const handleView = async (values: Values, helpers: FormikHelpers<Values>) => {
    setLastResult(null);
    await loadRecords(values.branchId);
    helpers.setSubmitting(false);
  };

  const toggleId = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((value) => value !== id) : [...prev, id]
    );
  };

  const allSelected = records.length > 0 && selectedIds.length === records.length;
  const selectedRows = records.filter((row) => selectedIds.includes(row.wrongPostingId));
  const totalDifference = records.reduce((sum, row) => sum + difference(row), 0);
  const selectedDifference = selectedRows.reduce((sum, row) => sum + difference(row), 0);
  const viewedBranch = branches.find((branch) => String(branch.branchID) === viewedBranchId);

  const runCorrection = async () => {
    setBusy(true);
    try {
      const count = selectedIds.length;
      await wrongPostingApi.correct(selectedIds);
      const message = `${count} wrong posting${count === 1 ? '' : 's'} corrected successfully.`;
      notifySuccess(message);
      setConfirmOpen(false);
      await loadRecords(viewedBranchId);
      setLastResult(message);
    } catch (err: unknown) {
      notifyError('Correction failed', getApiMessage(err, 'Unable to correct wrong postings.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <MasterFormShell
      icon={<FileWarning size={18} />}
      title="Wrong Postings"
      subtitle="Utilities → Wrong Postings"
      listPath={backTo}
      listLabel={nav ? nav.backLabel : 'Back'}
    >
      <Formik initialValues={{ branchId: '' }} validationSchema={schema} onSubmit={handleView}>
        {({ errors, touched, isSubmitting, setValues }) => (
          <Form noValidate>
            <MasterSection
              icon={<Building2 size={15} />}
              title="Branch"
              hint="Select a branch and click View to list receipt vouchers whose credit and debit do not match."
            >
              <div className="ut-toolbar">
                <div className="ut-toolbar-field">
                  <ReqLabel required htmlFor="branchId">
                    Branch
                  </ReqLabel>
                  <Field
                    as="select"
                    id="branchId"
                    name="branchId"
                    disabled={isSubmitting || busy}
                    className={`form-select${touched.branchId && errors.branchId ? ' is-invalid' : ''}`}
                    onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                      const branchId = event.target.value;
                      void setValues((cur) => ({ ...cur, branchId }));
                      setViewedBranchId('');
                      setRecords([]);
                      setSelectedIds([]);
                      setLoadError(null);
                      setLastResult(null);
                    }}
                  >
                    <option value="">Select branch</option>
                    {branches.map((branch) => (
                      <option key={branch.branchID} value={String(branch.branchID)}>
                        {branch.branchName}
                      </option>
                    ))}
                  </Field>
                  <MasterFieldError name="branchId" />
                </div>
                <button
                  type="submit"
                  className="sc-btn sc-btn--primary"
                  disabled={isSubmitting || loading || busy}
                >
                  <Eye size={15} />
                  {loading ? 'Loading…' : 'View'}
                </button>
              </div>
            </MasterSection>
          </Form>
        )}
      </Formik>

      <MasterSection icon={<ListChecks size={15} />} title="Wrongly Posted Receipt Vouchers">
        {!viewedBranchId ? (
          <div className="ut-note">
            <Info size={15} />
            <span>No branch viewed yet. Choose a branch above to load its open wrong postings.</span>
          </div>
        ) : (
          <>
            <div className="ut-stats">
              <div className="mc-stat is-blue">
                <span>Branch</span>
                <strong>{viewedBranch?.branchName ?? '—'}</strong>
              </div>
              <div className="mc-stat is-amber">
                <span>Open Entries</span>
                <strong>{records.length}</strong>
              </div>
              <div className="mc-stat is-red">
                <span>Total Difference</span>
                <strong>₹{money(totalDifference)}</strong>
              </div>
              <div className="mc-stat is-green">
                <span>Selected ({selectedIds.length})</span>
                <strong>₹{money(selectedDifference)}</strong>
              </div>
            </div>

            {loadError ? <div className="alert alert-danger py-2 mb-2">{loadError}</div> : null}
            {lastResult ? (
              <div className="alert alert-success py-2 mb-2 small" role="status">
                {lastResult}
              </div>
            ) : null}

            <div className="ut-table-wrap">
              <table className="cg-table enr-table">
                <thead>
                  <tr>
                    <th className="is-center">S.No</th>
                    <th className="ut-check-col">
                      <input
                        type="checkbox"
                        className="form-check-input"
                        aria-label="Select all"
                        checked={allSelected}
                        disabled={!records.length || loading || busy}
                        onChange={() =>
                          setSelectedIds(allSelected ? [] : records.map((row) => row.wrongPostingId))
                        }
                      />
                    </th>
                    <th>Posted Date</th>
                    <th>Voucher Ref</th>
                    <th className="is-num">Credit (₹)</th>
                    <th className="is-num">Debit (₹)</th>
                    <th className="is-num">Difference (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="cg-table-state">
                        <LoadingSpinner label="Loading wrong postings…" size="sm" />
                      </td>
                    </tr>
                  ) : records.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="cg-table-state">
                        No open wrong postings for this branch.
                      </td>
                    </tr>
                  ) : (
                    records.map((row, index) => {
                      const checked = selectedIds.includes(row.wrongPostingId);
                      return (
                        <tr
                          key={row.wrongPostingId}
                          className={checked ? 'ut-row-selected' : undefined}
                          onClick={() => !busy && toggleId(row.wrongPostingId)}
                          style={{ cursor: 'pointer' }}
                        >
                          <td className="is-center">{index + 1}</td>
                          <td className="ut-check-col">
                            <input
                              type="checkbox"
                              className="form-check-input"
                              checked={checked}
                              disabled={busy}
                              onClick={(event) => event.stopPropagation()}
                              onChange={() => toggleId(row.wrongPostingId)}
                              aria-label={`Select voucher ${row.voucherRef || row.wrongPostingId}`}
                            />
                          </td>
                          <td>{formatDate(row.postedDate)}</td>
                          <td>{row.voucherRef || <span className="ut-muted">—</span>}</td>
                          <td className="is-num">{money(row.creditAmount)}</td>
                          <td className="is-num">{money(row.debitAmount)}</td>
                          <td className="is-num ut-diff">{money(difference(row))}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </MasterSection>

      <footer className="sc-actions sc-actions--wrap">
        {selectedIds.length ? (
          <button
            type="button"
            className="sc-btn sc-btn--ghost me-auto"
            disabled={busy}
            onClick={() => setSelectedIds([])}
          >
            <RotateCcw size={15} />
            Clear Selection
          </button>
        ) : null}
        <button type="button" className="sc-btn sc-btn--ghost" disabled={busy} onClick={() => navigate(backTo)}>
          <X size={15} />
          Close
        </button>
        <button
          type="button"
          className="sc-btn sc-btn--success"
          disabled={!selectedIds.length || busy || loading}
          onClick={() => setConfirmOpen(true)}
        >
          <CheckCheck size={15} />
          {busy ? 'Correcting…' : `Correct Selected${selectedIds.length ? ` (${selectedIds.length})` : ''}`}
        </button>
      </footer>

      <ConfirmDialog
        open={confirmOpen}
        title="Correct Wrong Postings"
        message={`Mark ${selectedIds.length} selected posting${selectedIds.length === 1 ? '' : 's'} (difference ₹${money(selectedDifference)}) as corrected? They will be removed from the open list.`}
        confirmLabel="Correct"
        danger
        busy={busy}
        onCancel={() => {
          if (!busy) setConfirmOpen(false);
        }}
        onConfirm={() => void runCorrection()}
      />
    </MasterFormShell>
  );
}
