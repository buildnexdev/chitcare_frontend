/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the removal members payable register page for the reports payments.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardList, SlidersHorizontal, UserMinus } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  paymentReportApi,
  type PaymentReportLookups,
  type RemovalMembersPayableRow,
} from '../../../services/paymentReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import {
  exportReportExcel, sendReportWhatsApp,
  exportReportPdf,
  type ReportExportInput,
} from '../enrollments/reportExport';
import {
  formatDate,
  money,
  ReportActions,
  ReportCard,
  ReportPlaceholder,
  ReportSignatures,
  ReportStat,
  ReportTableState,
} from '../enrollments/reportShared';

const PAGE_PATH = '/reports/payments/removal-members-payable-register';

/*
 * This function is used to define the RemovalMembersPayableRegisterPage type.
*/
export default function RemovalMembersPayableRegisterPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<PaymentReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [rows, setRows] = useState<RemovalMembersPayableRow[]>([]);
  const [totals, setTotals] = useState({
    subscriptionAmount: 0,
    charges: 0,
    boc: 0,
    fortified: 0,
    netPayable: 0,
    paid: 0,
    outstanding: 0,
  });
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const data = await paymentReportApi.lookups();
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
    if (!branchId) {
      setError('Branch is required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await paymentReportApi.removalMembersPayable({
        branchId: Number(branchId),
      });
      setRows(result.data ?? []);
      setTotals(
        result.totals ?? {
          subscriptionAmount: 0,
          charges: 0,
          boc: 0,
          fortified: 0,
          netPayable: 0,
          paid: 0,
          outstanding: 0,
        }
      );
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate removal members payable register.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: 'Removal Members Payable Register',
    fileName: `removal-members-payable-register-${branchName || branchId}`,
    meta: [['Branch', branchName || '—']],
    columns: [
      { header: 'Subscriber' },
      { header: 'Chit Reference' },
      { header: 'Removal Date' },
      { header: 'Subscription', align: 'right' },
      { header: 'Charges', align: 'right' },
      { header: 'BOC', align: 'right' },
      { header: 'Forfeited', align: 'right' },
      { header: 'Net Payable', align: 'right' },
      { header: 'Paid', align: 'right' },
      { header: 'Outstanding', align: 'right' },
    ],
    rows: rows.map((row) => [
      row.subscriberName,
      row.chitReference,
      formatDate(row.removalDate),
      money(row.subscriptionAmount),
      money(row.charges),
      money(row.boc),
      money(row.fortified),
      money(row.netPayable),
      money(row.paid),
      money(row.outstanding),
    ]),
    footer: [
      'Total',
      '',
      '',
      money(totals.subscriptionAmount),
      money(totals.charges),
      money(totals.boc),
      money(totals.fortified),
      money(totals.netPayable),
      money(totals.paid),
      money(totals.outstanding),
    ],
    orientation: 'landscape',
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Removal Members Payable Register"
        description="Amounts refundable to removed members after charges, with paid and outstanding balances."
        icon={UserMinus}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose a branch, then generate the payable register."
        icon={SlidersHorizontal}
        className="d-print-none"
      >
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-3">
          <div className="col-lg-4 col-md-6">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Branch
            </label>
            <select className="form-select" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
              <option value="">Select branch</option>
              {(lookups?.branches ?? []).map((b) => (
                <option key={b.branchId} value={b.branchId}>
                  {b.branchName}
                </option>
              ))}
            </select>
          </div>
        </div>
        <ReportActions
          generating={loading}
          canPrint={generated && !loading && rows.length > 0}
          onExportPdf={() => exportReportPdf(exportInput())}
          onExportExcel={() => exportReportExcel(exportInput())}
          onSendWhatsApp={() => sendReportWhatsApp(exportInput())}
          onGenerate={() => void generate()}
          onBack={() => navigate(nav?.backTo || '/')}
          onMainMenu={() => navigate('/')}
        />
      </ReportCard>

      {generated ? (
        <ReportCard
          title="Removal Members Payable Register"
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong>
            </>
          }
          icon={ClipboardList}
        >
          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Members" value={rows.length} />
              <ReportStat label="Net Payable" value={money(totals.netPayable)} tone="primary" />
              <ReportStat label="Paid" value={money(totals.paid)} tone="success" />
              <ReportStat label="Outstanding" value={money(totals.outstanding)} tone="warning" />
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="is-center">S.No</th>
                  <th>Subscriber</th>
                  <th>Chit Reference</th>
                  <th>Removal Date</th>
                  <th className="text-end">Subscription</th>
                  <th className="text-end">Charges</th>
                  <th className="text-end">BOC</th>
                  <th className="text-end">Forfeited</th>
                  <th className="text-end">Net Payable</th>
                  <th className="text-end">Paid</th>
                  <th className="text-end">Outstanding</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={11}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No removed members with payables found for this branch."
                />
                {!loading &&
                  rows.map((row, idx) => (
                    <tr key={`${row.chitReference}-${idx}`}>
                      <td className="is-center">{idx + 1}</td>
                      <td>{row.subscriberName}</td>
                      <td className="fw-semibold">{row.chitReference}</td>
                      <td>{formatDate(row.removalDate)}</td>
                      <td className="text-end">{money(row.subscriptionAmount)}</td>
                      <td className="text-end">{money(row.charges)}</td>
                      <td className="text-end">{money(row.boc)}</td>
                      <td className="text-end">{money(row.fortified)}</td>
                      <td className="text-end fw-semibold">{money(row.netPayable)}</td>
                      <td className="text-end">{money(row.paid)}</td>
                      <td className="text-end fw-semibold">{money(row.outstanding)}</td>
                    </tr>
                  ))}
              </tbody>
              {!loading && rows.length > 0 ? (
                <tfoot>
                  <tr>
                    <td></td>
                    <td colSpan={4}>Total</td>
                    <td className="text-end">{money(totals.subscriptionAmount)}</td>
                    <td className="text-end">{money(totals.charges)}</td>
                    <td className="text-end">{money(totals.boc)}</td>
                    <td className="text-end">{money(totals.fortified)}</td>
                    <td className="text-end">{money(totals.netPayable)}</td>
                    <td className="text-end">{money(totals.paid)}</td>
                    <td className="text-end">{money(totals.outstanding)}</td>
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch above, then click Generate to view the removal members payable register." />
      )}
    </div>
  );
}
