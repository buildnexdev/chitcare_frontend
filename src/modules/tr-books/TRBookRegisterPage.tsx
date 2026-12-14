/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the trbook register page for the tr books.
 */
import {
  ArrowLeft,
  Download,
  FileSpreadsheet,
  FileText,
  Printer,
  Search,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  trBookApi,
  type TrBookRegister,
  type TrBookTransaction,
} from '../../services/trBookService';
import '../../styles/employee-list.css';

/*
 * This function is used to define the money type.
*/
const money = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '-'
    : value.toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 2,
      });

/*
 * This function is used to define the TRBookRegisterPage type.
*/
export default function TRBookRegisterPage() {
  const { id } = useParams<{ id: string }>();
  const trBookId = Number(id);
  const [register, setRegister] = useState<TrBookRegister | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [voucherType, setVoucherType] = useState('');
  const [transactionType, setTransactionType] = useState('');
  const [paymentMode, setPaymentMode] = useState('');
  const [voucherStatus, setVoucherStatus] = useState('');

  const loadRegister = useCallback(async () => {
    if (!Number.isInteger(trBookId) || trBookId < 1) {
      setError('Invalid TR Book.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await trBookApi.transactions(trBookId, {
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
        voucherType: voucherType || undefined,
        transactionType: transactionType || undefined,
        paymentMode: paymentMode || undefined,
        voucherStatus: voucherStatus || undefined,
      });
      setRegister(data);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load TR Book register.'
      );
      setRegister(null);
    } finally {
      setLoading(false);
    }
  }, [trBookId, dateFrom, dateTo, voucherType, transactionType, paymentMode, voucherStatus]);

  useEffect(() => {
    void loadRegister();
  }, [loadRegister]);

  const handleExportPlaceholder = (kind: string) => {
    window.alert(`${kind} will be available once voucher posting is connected.`);
  };

  const transactions: TrBookTransaction[] = register?.transactions ?? [];
  const book = register?.book;
  const summary = register?.summary;

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <Link
            to="/masters/tr-book-management"
            className="btn btn-sm btn-outline-secondary me-2"
            title="Back"
          >
            <ArrowLeft size={14} />
          </Link>
          <h2 className="h4 mb-0">
            {book ? `${book.trBookCode} — ${book.trBookName}` : 'TR Book Register'}
          </h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">
            {book
              ? `${book.trBookType} · ${book.branchName ?? ''} · ${book.financialYearCode ?? ''}`
              : 'Transaction register'}
          </p>
        </div>
        <div className="page-header-actions d-flex gap-2">
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            onClick={() => handleExportPlaceholder('Print TR Book')}
          >
            <Printer size={14} className="me-1" />
            Print
          </button>
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            onClick={() => handleExportPlaceholder('Export Excel')}
          >
            <FileSpreadsheet size={14} className="me-1" />
            Excel
          </button>
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            onClick={() => handleExportPlaceholder('Export PDF')}
          >
            <FileText size={14} className="me-1" />
            PDF
          </button>
        </div>
      </div>

      {summary ? (
        <div className="row g-3 mb-3">
          <div className="col-md-3">
            <div className="role-table-wrap p-3 h-100">
              <div className="text-muted small">Opening Balance</div>
              <div className="fs-5 fw-semibold">
                {money(summary.openingBalance)}{' '}
                <span className="text-muted small">{summary.openingBalanceType}</span>
              </div>
            </div>
          </div>
          <div className="col-md-3">
            <div className="role-table-wrap p-3 h-100">
              <div className="text-muted small">Total Receipts</div>
              <div className="fs-5 fw-semibold text-success">{money(summary.totalReceipts)}</div>
            </div>
          </div>
          <div className="col-md-3">
            <div className="role-table-wrap p-3 h-100">
              <div className="text-muted small">Total Payments</div>
              <div className="fs-5 fw-semibold text-danger">{money(summary.totalPayments)}</div>
            </div>
          </div>
          <div className="col-md-3">
            <div className="role-table-wrap p-3 h-100">
              <div className="text-muted small">Closing Balance</div>
              <div className="fs-5 fw-semibold">
                {money(summary.closingBalance)}{' '}
                <span className="text-muted small">{summary.closingBalanceType}</span>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <div className="role-table-wrap p-3 mb-3">
        <div className="row g-2 align-items-end">
          <div className="col-md-2">
            <label className="form-label small mb-1">Date From</label>
            <input
              type="date"
              className="form-control"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Date To</label>
            <input
              type="date"
              className="form-control"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Voucher Type</label>
            <select
              className="form-select"
              value={voucherType}
              onChange={(e) => setVoucherType(e.target.value)}
            >
              <option value="">All</option>
              <option value="Receipt">Receipt</option>
              <option value="Payment">Payment</option>
              <option value="Contra">Contra</option>
              <option value="Journal">Journal</option>
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Transaction Type</label>
            <select
              className="form-select"
              value={transactionType}
              onChange={(e) => setTransactionType(e.target.value)}
            >
              <option value="">All</option>
              <option value="Receipt">Receipt</option>
              <option value="Payment">Payment</option>
              <option value="Contra">Contra</option>
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Payment Mode</label>
            <select
              className="form-select"
              value={paymentMode}
              onChange={(e) => setPaymentMode(e.target.value)}
            >
              <option value="">All</option>
              <option value="Cash">Cash</option>
              <option value="Cheque">Cheque</option>
              <option value="NEFT">NEFT</option>
              <option value="RTGS">RTGS</option>
              <option value="UPI">UPI</option>
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Voucher Status</label>
            <select
              className="form-select"
              value={voucherStatus}
              onChange={(e) => setVoucherStatus(e.target.value)}
            >
              <option value="">All</option>
              <option value="Posted">Posted</option>
              <option value="Reversed">Reversed</option>
            </select>
          </div>
          <div className="col-md-auto">
            <button type="button" className="btn btn-primary" onClick={() => void loadRegister()}>
              <Search size={14} className="me-1" />
              Apply
            </button>
          </div>
        </div>
      </div>

      {error ? <div className="alert alert-danger py-2">{error}</div> : null}

      <div className="role-table-wrap">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Date</th>
                <th>Voucher Number</th>
                <th>Reference Number</th>
                <th>Particulars</th>
                <th>Narration</th>
                <th className="text-end">Debit</th>
                <th className="text-end">Credit</th>
                <th className="text-end">Balance</th>
                <th>Transaction Type</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={11} className="text-center text-muted py-4">
                    <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
                  </td>
                </tr>
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={11} className="text-center text-muted py-4">
                    No transactions posted yet. Opening balance is shown in the summary above.
                  </td>
                </tr>
              ) : (
                transactions.map((row, index) => (
                  <tr key={row.transactionId ?? index}>
                    <td>{row.transactionDate}</td>
                    <td>{row.voucherNumber ?? '-'}</td>
                    <td>{row.referenceNumber ?? '-'}</td>
                    <td>{row.particulars ?? '-'}</td>
                    <td>{row.narration ?? '-'}</td>
                    <td className="text-end">{row.debit ? money(row.debit) : '-'}</td>
                    <td className="text-end">{row.credit ? money(row.credit) : '-'}</td>
                    <td className="text-end">{money(row.balance)}</td>
                    <td>{row.transactionType}</td>
                    <td>
                      <span
                        className={`badge ${
                          row.status === 'Posted' ? 'bg-success' : 'bg-secondary'
                        }`}
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="text-end">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary"
                        onClick={() => handleExportPlaceholder('View Voucher')}
                      >
                        <Download size={14} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
