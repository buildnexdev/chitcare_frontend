/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the dcr new page for the reports collections.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileSpreadsheet, ReceiptIndianRupee, SlidersHorizontal } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  collectionReportApi,
  type CollectionReportLookups,
  type DcrNewRow,
} from '../../../services/collectionReportService';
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
  todayIso,
} from '../enrollments/reportShared';

const PAGE_PATH = '/reports/collections/dcr-new';

/*
 * This function is used to define the DcrGroup type.
*/
type DcrGroup = { group: string; rows: DcrNewRow[]; total: number };

/*
 * This function is used to define the DcrNewPage type.
*/
export default function DcrNewPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);

  const [lookups, setLookups] = useState<CollectionReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [date, setDate] = useState(todayIso());
  const [groups, setGroups] = useState<DcrGroup[]>([]);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const data = await collectionReportApi.lookups();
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
  const receiptCount = useMemo(() => groups.reduce((n, g) => n + g.rows.length, 0), [groups]);
  const grandTotal = useMemo(() => groups.reduce((n, g) => n + Number(g.total || 0), 0), [groups]);

  const generate = async () => {
    setError(null);
    if (!branchId || !date) {
      setError('Branch and Report Date are required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await collectionReportApi.dcrNew({
        branchId: Number(branchId),
        date,
      });
      setGroups(result.groups ?? []);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate DCR (New).'));
      setGroups([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: `Daily Collection Report [${formatDate(date)}]`,
    fileName: `dcr-new-${branchName || branchId}-${date}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Date', formatDate(date)],
    ],
    columns: [
      { header: 'Ref No' },
      { header: 'GSL No' },
      { header: 'Type' },
      { header: 'Sn' },
      { header: 'Group' },
      { header: 'Subscriber' },
      { header: 'Amount', align: 'right' },
    ],
    rows: groups.flatMap((group) => [
      ...group.rows.map((row) => [
        row.refNo,
        row.gslNo,
        row.type,
        row.sn,
        row.group,
        row.subscriberName,
        money(row.amount),
      ]),
      ['', '', '', '', group.group, 'Group Total', money(group.total)],
    ]),
    footer: ['Grand Total', '', '', '', '', '', money(grandTotal)],
    orientation: 'portrait',
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="D.C.R (New)"
        description="Group-wise daily collection report with group totals."
        icon={FileSpreadsheet}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <ReportCard
        title="Report Filters"
        subtitle="Choose branch and report date, then generate the report."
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
          <div className="col-lg-4 col-md-6">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Report Date
            </label>
            <input type="date" className="form-control" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
        </div>
        <ReportActions
          generating={loading}
          canPrint={generated && !loading && groups.length > 0}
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
          title={`Daily Collection Report [${formatDate(date)}]`}
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · Date <strong>{formatDate(date)}</strong>
            </>
          }
          icon={ReceiptIndianRupee}
        >
          {loading || groups.length === 0 ? (
            <div className="rpt-table-wrap">
              <table className="table rpt-table">
                <tbody>
                  <ReportTableState
                    colSpan={2}
                    loading={loading}
                    empty
                    emptyText="No collections found for the selected date."
                  />
                </tbody>
              </table>
            </div>
          ) : (
            <>
              <div className="rpt-stats">
                <ReportStat label="Groups" value={groups.length} />
                <ReportStat label="Receipts" value={receiptCount} tone="primary" />
                <ReportStat label="Grand Total" value={money(grandTotal)} tone="success" />
              </div>

              {groups.map((group) => (
                <div key={group.group} className="rpt-group-block">
                  <h4 className="rpt-section-title">
                    {group.group}
                    <span className="rpt-pill rpt-pill--success">{group.rows.length} receipts</span>
                  </h4>
                  <div className="rpt-table-wrap">
                    <table className="table rpt-table align-middle">
                      <thead>
                        <tr>
                          <th className="is-center">S.No</th>
                  <th>Ref No</th>
                          <th>GSL No</th>
                          <th>Type</th>
                          <th>Sn</th>
                          <th>Group</th>
                          <th>Subscriber</th>
                          <th className="text-end">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {group.rows.map((row, idx) => (
                          <tr key={`${row.refNo}-${idx}`}>
                      <td className="is-center">{idx + 1}</td>
                            <td className="fw-semibold">{row.refNo}</td>
                            <td>{row.gslNo}</td>
                            <td>{row.type}</td>
                            <td>{row.sn}</td>
                            <td>{row.group}</td>
                            <td>{row.subscriberName}</td>
                            <td className="text-end">{money(row.amount)}</td>
                          </tr>
                        ))}
                        <tr className="rpt-row-total">
                          <td colSpan={7}>Group Total</td>
                          <td className="text-end">{money(group.total)}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}

              <div className="rpt-table-wrap mt-3">
                <table className="table rpt-table">
                  <tbody>
                    <tr className="rpt-row-total">
                      <td>Grand Total</td>
                      <td className="text-end">{money(grandTotal)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </>
          )}
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and report date above, then click Generate to view the daily collection report." />
      )}
    </div>
  );
}
