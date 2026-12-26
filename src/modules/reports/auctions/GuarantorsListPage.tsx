/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the guarantors list page for the reports auctions.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, SlidersHorizontal, UsersRound } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  auctionReportApi,
  type AuctionReportLookups,
  type GuarantorListRow,
} from '../../../services/auctionReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import {
  exportReportExcel, sendReportWhatsApp,
  exportReportPdf,
  type ReportExportInput,
} from '../enrollments/reportExport';
import {
  formatDate,
  ReportActions,
  ReportCard,
  ReportPlaceholder,
  ReportSignatures,
  ReportStat,
  ReportTableState,
} from '../enrollments/reportShared';

const PAGE_PATH = '/reports/auctions/guarantors-list';

/*
 * This function is used to define the GuarantorsListPage type.
*/
export default function GuarantorsListPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<AuctionReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [groupId, setGroupId] = useState('');
  const [header, setHeader] = useState<{ town: string; group: string; date: string } | null>(
    null
  );
  const [rows, setRows] = useState<GuarantorListRow[]>([]);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const data = await auctionReportApi.lookups();
        setLookups(data);
        if (data.branches[0]) setBranchId(String(data.branches[0].branchId));
      } catch {
        setLookups(null);
      }
    })();
  }, []);

  useEffect(() => {
    if (!branchId) return;
    void auctionReportApi
      .lookups(Number(branchId))
      .then((data) => {
        setLookups(data);
        setGroupId('');
      })
      .catch(() => undefined);
  }, [branchId]);

  const branchGroups = useMemo(
    () => (lookups?.groups ?? []).filter((g) => String(g.branchId) === branchId),
    [lookups, branchId]
  );
  const branchName = useMemo(
    () => lookups?.branches.find((b) => String(b.branchId) === branchId)?.branchName ?? '',
    [lookups, branchId]
  );
  const withGuarantor = useMemo(
    () => rows.filter((r) => String(r.guarantorText || '').trim() !== '').length,
    [rows]
  );

  const generate = async () => {
    setError(null);
    if (!branchId || !groupId) {
      setError('Branch and Group Name are required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await auctionReportApi.guarantorsList({
        branchId: Number(branchId),
        groupId: Number(groupId),
      });
      setHeader(result.header);
      setRows(result.data ?? []);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate guarantors list.'));
      setRows([]);
      setHeader(null);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: 'Group Wise Guarantors List',
    fileName: `guarantors-list-${header?.group || groupId}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Town', header?.town || '—'],
      ['Group', header?.group || '—'],
      ['Date', formatDate(header?.date)],
    ],
    columns: [
      { header: 'Ticket No' },
      { header: 'Subscriber' },
      { header: 'Guarantor' },
      { header: 'Address' },
    ],
    rows: rows.map((row) => [
      row.ticketNo,
      row.subscriberName,
      row.guarantorText || '—',
      row.addressText || '—',
    ]),
    orientation: 'portrait',
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Guarantors List"
        description="Guarantor details for every ticket in a chit group."
        icon={ShieldCheck}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch and group, then generate the guarantors list."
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
              <span className="text-danger">*</span> Group Name
            </label>
            <select className="form-select" value={groupId} onChange={(e) => setGroupId(e.target.value)}>
              <option value="">Select group</option>
              {branchGroups.map((g) => (
                <option key={g.groupId} value={g.groupId}>
                  {g.groupCode}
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
          title="Group Wise Guarantors List"
          subtitle={
            header ? (
              <>
                Town <strong>{header.town || '—'}</strong> · Group{' '}
                <strong>{header.group || '—'}</strong> · {formatDate(header.date)}
              </>
            ) : (
              <>
                Branch <strong>{branchName || '—'}</strong>
              </>
            )
          }
          icon={UsersRound}
        >
          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Tickets" value={rows.length} />
              <ReportStat label="With Guarantor" value={withGuarantor} tone="success" />
              <ReportStat label="Without Guarantor" value={rows.length - withGuarantor} tone="warning" />
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="is-center">S.No</th>
                  <th>Ticket No</th>
                  <th>Subscriber</th>
                  <th>Guarantor</th>
                  <th>Address</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={5}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No tickets found for the selected group."
                />
                {!loading &&
                  rows.map((row, index) => (
                    <tr key={row.ticketNo}>
                      <td className="is-center">{index + 1}</td>
                      <td className="fw-semibold">{row.ticketNo}</td>
                      <td>{row.subscriberName}</td>
                      <td style={{ whiteSpace: 'pre-line' }}>
                        {row.guarantorText || <span className="rpt-pill rpt-pill--warning">Not added</span>}
                      </td>
                      <td style={{ whiteSpace: 'pre-line' }}>{row.addressText || '—'}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and group above, then click Generate to view the guarantors list." />
      )}
    </div>
  );
}
