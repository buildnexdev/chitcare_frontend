/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the group wise outstanding month wise page for the reports outstandings.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarRange, SlidersHorizontal, UsersRound } from 'lucide-react';
import { PageHeader, StatusBadge } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  outstandingReportApi,
  type MonthWiseOutstandingRow,
  type OutstandingReportLookups,
} from '../../../services/outstandingReportService';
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
  ReportSignatures,
  ReportStat,
  ReportTableState,
  todayIso,
} from '../enrollments/reportShared';
import {
  emptyMonthTotals,
  monthLabels,
  monthTotalCells,
  PositionBreakupTable,
  type PositionBreakup,
} from './outstandingShared';

const PAGE_PATH = '/reports/outstandings/group-wise-outstanding-month-wise';

/*
 * This function is used to define the MonthWiseHeader type.
*/
type MonthWiseHeader = {
  groupName: string;
  auctionDay: string | null;
  auctionTime: string | null;
  chitAmount: number;
  runningInst: string;
  byeLawNo: string | null;
  installments: number;
  termDate: string | null;
  byeLawDate: string | null;
  commencementDate: string | null;
  reportDate: string;
};

/*
 * This function is used to define the GroupWiseOutstandingMonthWisePage type.
*/
export default function GroupWiseOutstandingMonthWisePage() {

  // Handle with Use Navigate Hook
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);

  /******************* Handle with Use State Hooks *******************/
  const [lookups, setLookups] = useState<OutstandingReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [groupId, setGroupId] = useState('');
  const [dueDate, setDueDate] = useState(todayIso());
  const [header, setHeader] = useState<MonthWiseHeader | null>(null);
  const [rows, setRows] = useState<MonthWiseOutstandingRow[]>([]);
  const [monthHeaders, setMonthHeaders] = useState(['', '', '']);
  const [totals, setTotals] = useState(emptyMonthTotals());
  const [breakup, setBreakup] = useState<PositionBreakup>({ nps: 0, sb: 0, ps: 0, sf: 0, total: 0 });
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /******************* Handle with Use Effect Hook *******************/
  useEffect(() => {
    void (async () => {
      try {
        const data = await outstandingReportApi.lookups();
        setLookups(data);
        if (data.branches[0]) setBranchId(String(data.branches[0].branchId));
      } catch {
        setLookups(null);
      }
    })();
  }, []);

  useEffect(() => {
    if (!branchId) return;
    void outstandingReportApi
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
  const months = monthLabels(monthHeaders);

  const generate = async () => {
    setError(null);
    if (!branchId || !groupId || !dueDate) {
      setError('Branch, Group and Due Date are required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await outstandingReportApi.groupWiseMonth({
        branchId: Number(branchId),
        groupId: Number(groupId),
        dueDate,
      });
      setHeader(result.header);
      setRows(result.data ?? []);
      setTotals(result.totals);
      setMonthHeaders(result.monthHeaders ?? ['', '', '']);
      setBreakup(result.positionBreakup);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate group wise outstanding (month wise).'));
      setRows([]);
      setHeader(null);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: `Group Wise Outstanding (Month Wise) — ${header?.groupName ?? ''}`,
    fileName: `group-outstanding-month-wise-${header?.groupName || groupId}-${dueDate}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Group', header?.groupName || '—'],
      ['Chit Amount', money(header?.chitAmount)],
      ['Running Inst', header?.runningInst || '—'],
      ['Due Date', formatDate(dueDate)],
    ],
    columns: [
      { header: 'S.No', align: 'right' },
      { header: 'Ticket' },
      { header: 'Subscriber' },
      { header: 'Status' },
      { header: 'Due Inst' },
      { header: 'Prev Due', align: 'right' },
      { header: months[0], align: 'right' },
      { header: months[1], align: 'right' },
      { header: months[2], align: 'right' },
      { header: 'Less At Cr', align: 'right' },
      { header: 'Net Due', align: 'right' },
      { header: 'Phone' },
      { header: 'Penalty', align: 'right' },
    ],
    rows: [
      ...rows.map((row) => [
        row.sno,
        row.tkt,
        row.subscriberName,
        row.status,
        row.dueInst,
        money(row.prevDue),
        money(row.month1),
        money(row.month2),
        money(row.month3),
        money(row.lessAtCr),
        money(row.netDue),
        row.phone,
        money(row.penalty),
      ]),
      ['Total', '', '', '', '', ...monthTotalCells(totals), '', money(totals.penalty)],
      ['', '', 'Position Breakup', '', '', '', '', '', '', '', '', '', ''],
      ['', '', 'N.P.S.', '', '', '', '', '', '', '', money(breakup.nps), '', ''],
      ['', '', 'S.B.', '', '', '', '', '', '', '', money(breakup.sb), '', ''],
      ['', '', 'P.S.', '', '', '', '', '', '', '', money(breakup.ps), '', ''],
      ['', '', 'S.F.', '', '', '', '', '', '', '', money(breakup.sf), '', ''],
    ],
    footer: ['', '', 'Breakup Total', '', '', '', '', '', '', '', money(breakup.total), '', ''],
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Group Wise Outstanding (Month Wise)"
        description="Three-month dues of every ticket in a group, with position breakup."
        icon={CalendarRange}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch, group and due date, then generate the report."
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
              <span className="text-danger">*</span> Group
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
          <div className="col-lg-4 col-md-6">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Due Date
            </label>
            <input
              type="date"
              className="form-control"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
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
          title={header ? `Group ${header.groupName}` : 'Group Wise Outstanding'}
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · Due date {formatDate(dueDate)}
            </>
          }
          icon={UsersRound}
        >
          {header && !loading ? (
            <ReportDetails
              items={[
                ['Chit Amount', money(header.chitAmount)],
                ['Running Inst', header.runningInst || '—'],
                ['Installments', header.installments || '—'],
                ['Auction', [header.auctionDay, header.auctionTime].filter(Boolean).join(' · ') || '—'],
                ['Commenced', formatDate(header.commencementDate)],
                ['Terminates', formatDate(header.termDate)],
                ['Bye-Law', [header.byeLawNo, formatDate(header.byeLawDate)].filter(Boolean).join(' · ') || '—'],
                ['Report Date', header.reportDate ? new Date(header.reportDate).toLocaleString('en-IN') : '—'],
              ]}
            />
          ) : null}

          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Tickets" value={rows.length} />
              <ReportStat label="Previous Due" value={money(totals.prevDue)} tone="warning" />
              <ReportStat label="Less At Credit" value={money(totals.lessAtCr)} tone="success" />
              <ReportStat label="Net Due" value={money(totals.netDue)} tone="primary" />
              <ReportStat label="Penalty" value={money(totals.penalty)} />
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="text-end">S.No</th>
                  <th>Ticket</th>
                  <th>Subscriber</th>
                  <th>Status</th>
                  <th>Due Inst</th>
                  <th className="text-end">Prev Due</th>
                  <th className="text-end">{months[0]}</th>
                  <th className="text-end">{months[1]}</th>
                  <th className="text-end">{months[2]}</th>
                  <th className="text-end">Less At Cr</th>
                  <th className="text-end">Net Due</th>
                  <th>Phone</th>
                  <th className="text-end">Penalty</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={13}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No outstanding tickets in this group."
                />
                {!loading &&
                  rows.map((row) => (
                    <tr key={`${row.tkt}-${row.sno}`}>
                      <td className="text-end">{row.sno}</td>
                      <td className="fw-semibold">{row.tkt}</td>
                      <td>{row.subscriberName}</td>
                      <td>
                        <StatusBadge>{row.status}</StatusBadge>
                      </td>
                      <td>{row.dueInst}</td>
                      <td className="text-end">{money(row.prevDue)}</td>
                      <td className="text-end">{money(row.month1)}</td>
                      <td className="text-end">{money(row.month2)}</td>
                      <td className="text-end">{money(row.month3)}</td>
                      <td className="text-end">{money(row.lessAtCr)}</td>
                      <td className="text-end fw-semibold">{money(row.netDue)}</td>
                      <td>{row.phone || '—'}</td>
                      <td className="text-end">{money(row.penalty)}</td>
                    </tr>
                  ))}
              </tbody>
              {!loading && rows.length > 0 ? (
                <tfoot>
                  <tr>
                    <td colSpan={5}>Total</td>
                    <td className="text-end">{money(totals.prevDue)}</td>
                    <td className="text-end">{money(totals.month1)}</td>
                    <td className="text-end">{money(totals.month2)}</td>
                    <td className="text-end">{money(totals.month3)}</td>
                    <td className="text-end">{money(totals.lessAtCr)}</td>
                    <td className="text-end">{money(totals.netDue)}</td>
                    <td />
                    <td className="text-end">{money(totals.penalty)}</td>
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>

          {!loading && rows.length > 0 ? <PositionBreakupTable breakup={breakup} /> : null}
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch, group and due date above, then click Generate to view the outstanding." />
      )}
    </div>
  );
}
