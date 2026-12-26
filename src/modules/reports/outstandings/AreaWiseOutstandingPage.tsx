/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the area wise outstanding page for the reports outstandings.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPinned, SlidersHorizontal, Wallet } from 'lucide-react';
import { PageHeader, StatusBadge } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  outstandingReportApi,
  type AreaWiseOutstandingRow,
  type MonthTotals,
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
  ReportPlaceholder,
  ReportSignatures,
  ReportStat,
  ReportTableState,
  todayIso,
} from '../enrollments/reportShared';
import {
  emptyMonthTotals,
  MemberStatusFilter,
  monthLabels,
  monthTotalCells,
} from './outstandingShared';

const PAGE_PATH = '/reports/outstandings/area-wise-outstanding';

/*
 * This function is used to define the GroupBlock type.
*/
type GroupBlock = { groupCode: string; rows: AreaWiseOutstandingRow[]; subtotal: MonthTotals };

/*
 * This function is used to define the AreaWiseOutstandingPage type.
*/
export default function AreaWiseOutstandingPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<OutstandingReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [areaId, setAreaId] = useState('');
  const [date, setDate] = useState(todayIso());
  const [memberStatus, setMemberStatus] = useState('All');
  const [printAddress, setPrintAddress] = useState(false);
  const [allBranches, setAllBranches] = useState(false);
  const [groups, setGroups] = useState<GroupBlock[]>([]);
  const [monthHeaders, setMonthHeaders] = useState(['', '', '']);
  const [totals, setTotals] = useState(emptyMonthTotals());
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
        setAreaId('');
      })
      .catch(() => undefined);
  }, [branchId]);

  const branchAreas = useMemo(
    () => (lookups?.areas ?? []).filter((a) => allBranches || String(a.branchId) === branchId),
    [lookups, branchId, allBranches]
  );
  const branchName = useMemo(
    () => lookups?.branches.find((b) => String(b.branchId) === branchId)?.branchName ?? '',
    [lookups, branchId]
  );
  const areaName = useMemo(
    () => branchAreas.find((a) => String(a.areaId) === areaId)?.areaName ?? '',
    [branchAreas, areaId]
  );
  const memberCount = useMemo(() => groups.reduce((n, g) => n + g.rows.length, 0), [groups]);
  const months = monthLabels(monthHeaders);

  const generate = async () => {
    setError(null);
    if (!branchId || !areaId || !date) {
      setError('Branch, Area and Date are required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await outstandingReportApi.areaWise({
        branchId: Number(branchId),
        areaId: Number(areaId),
        date,
        memberStatus,
        printAddress: printAddress ? 1 : 0,
        allBranches: allBranches ? 1 : 0,
      });
      setGroups(result.groups ?? []);
      setTotals(result.totals ?? emptyMonthTotals());
      setMonthHeaders(result.monthHeaders ?? ['', '', '']);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate area wise outstanding.'));
      setGroups([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: 'Area Wise Outstanding',
    fileName: `area-wise-outstanding-${areaName || areaId}-${date}`,
    meta: [
      ['Branch', allBranches ? 'All branches' : branchName || '—'],
      ['Area', areaName || '—'],
      ['As on', formatDate(date)],
      ['Status', memberStatus],
    ],
    columns: [
      { header: 'Chit Ref' },
      { header: 'Subscriber' },
      { header: 'Status' },
      { header: 'Inst' },
      { header: 'Prev Due', align: 'right' },
      { header: months[0], align: 'right' },
      { header: months[1], align: 'right' },
      { header: months[2], align: 'right' },
      { header: 'Less At Cr', align: 'right' },
      { header: 'Net Due', align: 'right' },
      { header: 'Penalty', align: 'right' },
      { header: 'City' },
      { header: 'Notice' },
    ],
    rows: groups.flatMap((group) => [
      ...group.rows.map((row) => [
        row.chitRef,
        row.address ? `${row.subscriberName}\n${row.address}` : row.subscriberName,
        row.status,
        row.inst,
        money(row.prevDue),
        money(row.month1),
        money(row.month2),
        money(row.month3),
        money(row.lessAtCr),
        money(row.netDue),
        money(row.penalty),
        row.cityName || '',
        row.notice || '',
      ]),
      [`Sub Total (${group.groupCode})`, '', '', '', ...monthTotalCells(group.subtotal), money(group.subtotal.penalty), '', ''],
    ]),
    footer: ['Grand Total', '', '', '', ...monthTotalCells(totals), money(totals.penalty), '', ''],
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Area Wise Outstanding"
        description="Group-wise dues of members living in a selected area."
        icon={MapPinned}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch, area and date, then generate the report."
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
              <span className="text-danger">*</span> Area
            </label>
            <select
              className="form-select"
              value={areaId}
              disabled={branchAreas.length === 0}
              onChange={(e) => setAreaId(e.target.value)}
            >
              <option value="">{branchAreas.length === 0 ? 'No areas' : 'Select area'}</option>
              {branchAreas.map((a) => (
                <option key={a.areaId} value={a.areaId}>
                  {a.areaName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-lg-4 col-md-6">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> As on Date
            </label>
            <input type="date" className="form-control" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <MemberStatusFilter
            idPrefix="areaOut"
            options={lookups?.memberStatuses}
            memberStatus={memberStatus}
            onMemberStatus={setMemberStatus}
            printAddress={printAddress}
            onPrintAddress={setPrintAddress}
            allBranches={allBranches}
            onAllBranches={setAllBranches}
          />
        </div>
        <ReportActions
          generating={loading}
          canPrint={generated && !loading && memberCount > 0}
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
          title="Area Wise Outstanding"
          subtitle={
            <>
              Area <strong>{areaName || '—'}</strong> · {allBranches ? 'All branches' : branchName} · As on{' '}
              {formatDate(date)} · {memberStatus}
            </>
          }
          icon={Wallet}
        >
          {!loading && memberCount > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Groups" value={groups.length} />
              <ReportStat label="Members" value={memberCount} />
              <ReportStat label="Previous Due" value={money(totals.prevDue)} tone="warning" />
              <ReportStat label="Net Due" value={money(totals.netDue)} tone="primary" />
              <ReportStat label="Penalty" value={money(totals.penalty)} />
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="is-center">S.No</th>
                  <th>Chit Ref</th>
                  <th>Subscriber</th>
                  <th>Status</th>
                  <th>Inst</th>
                  <th className="text-end">Prev Due</th>
                  <th className="text-end">{months[0]}</th>
                  <th className="text-end">{months[1]}</th>
                  <th className="text-end">{months[2]}</th>
                  <th className="text-end">Less At Cr</th>
                  <th className="text-end">Net Due</th>
                  <th className="text-end">Penalty</th>
                  <th>City</th>
                  <th>Notice</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={14}
                  loading={loading}
                  empty={memberCount === 0}
                  emptyText="No outstanding members in the selected area."
                />
                {!loading &&
                  groups.flatMap((group) => [
                    ...group.rows.map((row, index) => (
                      <tr key={`${group.groupCode}-${row.sno}`}>
                      <td className="is-center">{index + 1}</td>
                        <td className="fw-semibold">{row.chitRef}</td>
                        <td>
                          {row.subscriberName}
                          {row.address ? <div className="small text-muted">{row.address}</div> : null}
                        </td>
                        <td>
                          <StatusBadge>{row.status}</StatusBadge>
                        </td>
                        <td>{row.inst}</td>
                        <td className="text-end">{money(row.prevDue)}</td>
                        <td className="text-end">{money(row.month1)}</td>
                        <td className="text-end">{money(row.month2)}</td>
                        <td className="text-end">{money(row.month3)}</td>
                        <td className="text-end">{money(row.lessAtCr)}</td>
                        <td className="text-end fw-semibold">{money(row.netDue)}</td>
                        <td className="text-end">{money(row.penalty)}</td>
                        <td>{row.cityName || '—'}</td>
                        <td>{row.notice || ''}</td>
                      </tr>
                    )),
                    <tr key={`${group.groupCode}-sub`} className="rpt-row-total">
                      <td colSpan={5}>Sub Total ({group.groupCode})</td>
                      <td className="text-end">{money(group.subtotal.prevDue)}</td>
                      <td className="text-end">{money(group.subtotal.month1)}</td>
                      <td className="text-end">{money(group.subtotal.month2)}</td>
                      <td className="text-end">{money(group.subtotal.month3)}</td>
                      <td className="text-end">{money(group.subtotal.lessAtCr)}</td>
                      <td className="text-end">{money(group.subtotal.netDue)}</td>
                      <td className="text-end">{money(group.subtotal.penalty)}</td>
                      <td colSpan={3} />
                    </tr>,
                  ])}
              </tbody>
              {!loading && memberCount > 0 ? (
                <tfoot>
                  <tr>
                    <td></td>
                    <td colSpan={5}>Grand Total</td>
                    <td className="text-end">{money(totals.prevDue)}</td>
                    <td className="text-end">{money(totals.month1)}</td>
                    <td className="text-end">{money(totals.month2)}</td>
                    <td className="text-end">{money(totals.month3)}</td>
                    <td className="text-end">{money(totals.lessAtCr)}</td>
                    <td className="text-end">{money(totals.netDue)}</td>
                    <td className="text-end">{money(totals.penalty)}</td>
                    <td colSpan={3} />
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch, area and date above, then click Generate to view the outstanding." />
      )}
    </div>
  );
}
