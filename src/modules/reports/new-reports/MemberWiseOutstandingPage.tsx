/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the member wise outstanding page for the reports new reports.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SlidersHorizontal, UserRoundSearch, Wallet } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { newReportApi, type NewReportLookups } from '../../../services/newReportService';
import type { CompanyInfo } from '../../../services/accountReportService';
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
  ReportDetails,
  ReportPlaceholder,
  ReportSegment,
  ReportSignatures,
  ReportStat,
  ReportTableState,
  todayIso,
} from '../enrollments/reportShared';
import { CompanyReportHeader } from '../accounts/accountsReportShared';

const PAGE_PATH = '/reports/new-reports/member-wise-outstanding';

/*
 * This function is used to define the MemberWiseOutstandingPage type.
*/
export default function MemberWiseOutstandingPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<NewReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [memberName, setMemberName] = useState('');
  const [groupStatus, setGroupStatus] = useState('Both');
  const [asOnDate, setAsOnDate] = useState(todayIso());
  const [company, setCompany] = useState<CompanyInfo | null>(null);
  const [resultBranch, setResultBranch] = useState('');
  const [resolvedMember, setResolvedMember] = useState('');
  const [memberAddress, setMemberAddress] = useState('');
  const [rows, setRows] = useState<
    Array<{
      sno: number;
      ticketNumber: string;
      type: string;
      ca: string;
      groupCode: string;
      prized: string;
      dueInst: number;
      prevDue: number;
      currentDue: number;
      netDue: number;
      dcBal: number;
      totDue: number;
    }>
  >([]);
  const [totals, setTotals] = useState<Record<string, number>>({});
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void newReportApi.lookups().then(setLookups).catch(() => setLookups(null));
  }, []);

  const selectedBranch = useMemo(
    () => lookups?.branches.find((b) => String(b.branchId) === branchId)?.branchName ?? '',
    [lookups, branchId]
  );
  const branchName = resultBranch || selectedBranch;

  const generate = async () => {
    setError(null);
    if (!branchId || !memberName.trim()) {
      setError('Branch and member name are required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await newReportApi.memberWiseOutstanding({
        branchId: Number(branchId),
        memberName: memberName.trim(),
        groupStatus,
        asOnDate,
      });
      setCompany(result.company);
      setResultBranch(result.branchName);
      setResolvedMember(result.memberName);
      setMemberAddress(result.memberAddress);
      setRows(result.data ?? []);
      setTotals(result.totals ?? {});
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate report.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: 'Member Wise Outstanding',
    fileName: `member-wise-outstanding-${resolvedMember || memberName.trim()}-${asOnDate}`,
    meta: [
      ['Company', company?.companyName || '—'],
      ['Branch', branchName || '—'],
      ['Member', resolvedMember || memberName.trim() || '—'],
      ['Address', memberAddress || '—'],
      ['Group Status', groupStatus],
      ['As on', formatDate(asOnDate)],
    ],
    columns: [
      { header: 'Ticket' },
      { header: 'Type' },
      { header: 'Collection Agent' },
      { header: 'Group' },
      { header: 'Prized' },
      { header: 'Due Inst', align: 'right' },
      { header: 'Prev Due', align: 'right' },
      { header: 'Current Due', align: 'right' },
      { header: 'Net Due', align: 'right' },
      { header: 'DC Balance', align: 'right' },
      { header: 'Total Due', align: 'right' },
    ],
    rows: rows.map((row) => [
      row.ticketNumber,
      row.type,
      row.ca,
      row.groupCode,
      row.prized,
      row.dueInst,
      money(row.prevDue),
      money(row.currentDue),
      money(row.netDue),
      money(row.dcBal),
      money(row.totDue),
    ]),
    footer: [
      'Total',
      '',
      '',
      '',
      '',
      '',
      money(totals.prevDue ?? 0),
      money(totals.currentDue ?? 0),
      money(totals.netDue ?? 0),
      money(totals.dcBal ?? 0),
      money(totals.totDue ?? 0),
    ],
    orientation: 'landscape',
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Member Wise Outstanding"
        description="All chit tickets of a member with previous, current and total dues as on a date."
        icon={UserRoundSearch}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch, member and group status, then generate the outstanding report."
        icon={SlidersHorizontal}
        className="d-print-none"
      >
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-3">
          <div className="col-lg-3 col-md-6">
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
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Member Name
            </label>
            <input
              className="form-control"
              value={memberName}
              onChange={(e) => setMemberName(e.target.value)}
              placeholder="Search member name"
            />
          </div>
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">Group Status</label>
            <ReportSegment
              options={lookups?.groupStatuses ?? ['Running', 'Closed', 'Both']}
              value={groupStatus}
              onChange={setGroupStatus}
              ariaLabel="Group status"
            />
          </div>
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">As on Date</label>
            <input
              type="date"
              className="form-control"
              value={asOnDate}
              onChange={(e) => setAsOnDate(e.target.value)}
            />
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
          title="Member Wise Outstanding"
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · {groupStatus} groups · As on {formatDate(asOnDate)}
            </>
          }
          icon={Wallet}
        >
          {!loading ? <CompanyReportHeader company={company} title="Member Wise Outstanding" /> : null}
          {!loading && (resolvedMember || memberAddress) ? (
            <ReportDetails
              items={[
                ['Member', resolvedMember || '—'],
                ['Address', memberAddress || '—'],
              ]}
            />
          ) : null}

          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Tickets" value={rows.length} />
              <ReportStat label="Previous Due" value={money(totals.prevDue ?? 0)} tone="warning" />
              <ReportStat label="Current Due" value={money(totals.currentDue ?? 0)} />
              <ReportStat label="Net Due" value={money(totals.netDue ?? 0)} tone="primary" />
              <ReportStat label="Total Due" value={money(totals.totDue ?? 0)} tone="success" />
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="is-center">S.No</th>
                  <th>Ticket</th>
                  <th>Type</th>
                  <th>Collection Agent</th>
                  <th>Group</th>
                  <th>Prized</th>
                  <th className="text-end">Due Inst</th>
                  <th className="text-end">Prev Due</th>
                  <th className="text-end">Current Due</th>
                  <th className="text-end">Net Due</th>
                  <th className="text-end">DC Balance</th>
                  <th className="text-end">Total Due</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={12}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No outstanding tickets found for this member."
                />
                {!loading &&
                  rows.map((row, index) => (
                    <tr key={`${row.groupCode}-${row.ticketNumber}-${row.sno}`}>
                      <td className="is-center">{index + 1}</td>
                      <td className="fw-semibold">{row.ticketNumber}</td>
                      <td>{row.type}</td>
                      <td>{row.ca || '—'}</td>
                      <td>{row.groupCode}</td>
                      <td>
                        {row.prized ? <span className="rpt-pill">{row.prized}</span> : '—'}
                      </td>
                      <td className="text-end">{row.dueInst}</td>
                      <td className="text-end">{money(row.prevDue)}</td>
                      <td className="text-end">{money(row.currentDue)}</td>
                      <td className="text-end">{money(row.netDue)}</td>
                      <td className="text-end">{money(row.dcBal)}</td>
                      <td className="text-end fw-semibold">{money(row.totDue)}</td>
                    </tr>
                  ))}
              </tbody>
              {!loading && rows.length > 0 ? (
                <tfoot>
                  <tr>
                    <td></td>
                    <td colSpan={7}>Total</td>
                    <td className="text-end">{money(totals.prevDue ?? 0)}</td>
                    <td className="text-end">{money(totals.currentDue ?? 0)}</td>
                    <td className="text-end">{money(totals.netDue ?? 0)}</td>
                    <td className="text-end">{money(totals.dcBal ?? 0)}</td>
                    <td className="text-end">{money(totals.totDue ?? 0)}</td>
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and enter a member name above, then click Generate to view the member's outstanding." />
      )}
    </div>
  );
}
