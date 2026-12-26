/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the persons report page for the reports new reports.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Contact, SlidersHorizontal, UsersRound } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { newReportApi, type NewReportLookups } from '../../../services/newReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import {
  exportReportExcel, sendReportWhatsApp,
  exportReportPdf,
  type ReportExportInput,
} from '../enrollments/reportExport';
import {
  ReportActions,
  ReportCard,
  ReportPlaceholder,
  ReportSignatures,
  ReportStat,
  ReportTableState,
  ReportToggle,
} from '../enrollments/reportShared';

const PAGE_PATH = '/reports/new-reports/persons-report';

const DEFAULT_TYPES = ['Member', 'Agent', 'Guarantor', 'Staff'];

/*
 * This function is used to define the PersonsReportPage type.
*/
export default function PersonsReportPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<NewReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [dateRange, setDateRange] = useState('All');
  const [types, setTypes] = useState<string[]>(DEFAULT_TYPES);
  const [rows, setRows] = useState<
    Array<{
      personName: string;
      address: string;
      code: string;
      soDo: string;
      phone: string;
      activity: string;
    }>
  >([]);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void newReportApi.lookups().then(setLookups).catch(() => setLookups(null));
  }, []);

  const branchName = useMemo(
    () => lookups?.branches.find((b) => String(b.branchId) === branchId)?.branchName ?? '',
    [lookups, branchId]
  );
  const typesLabel = types.length === DEFAULT_TYPES.length ? 'All types' : types.join(', ') || 'None';
  const withPhone = useMemo(() => rows.filter((r) => r.phone?.trim()).length, [rows]);

  const toggleType = (type: string) => {
    setTypes((prev) => (prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]));
  };

  const generate = async () => {
    setError(null);
    setLoading(true);
    setGenerated(true);
    try {
      const result = await newReportApi.personsReport({
        ...(branchId ? { branchId: Number(branchId) } : {}),
        dateRange,
        types: types.length === DEFAULT_TYPES.length ? 'All' : types.join(','),
      });
      setRows(result.data ?? []);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate persons report.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: 'Persons Report',
    fileName: `persons-report-${branchName || 'all-branches'}`,
    meta: [
      ['Branch', branchName || 'All branches'],
      ['Date Range', dateRange],
      ['Person Types', typesLabel],
    ],
    columns: [
      { header: 'Name' },
      { header: 'Address' },
      { header: 'Code' },
      { header: 'S/o or D/o' },
      { header: 'Phone' },
      { header: 'Type (M/A/G/S)' },
    ],
    rows: rows.map((row) => [row.personName, row.address, row.code, row.soDo, row.phone, row.activity]),
    orientation: 'portrait',
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Persons Report"
        description="Directory of members, agents, guarantors and staff with address and phone."
        icon={Contact}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch, period and person types, then generate the report."
        icon={SlidersHorizontal}
        className="d-print-none"
      >
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-3">
          <div className="col-lg-4 col-md-6">
            <label className="form-label small mb-1">Branch</label>
            <select className="form-select" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
              <option value="">All branches</option>
              {(lookups?.branches ?? []).map((b) => (
                <option key={b.branchId} value={b.branchId}>
                  {b.branchName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-lg-4 col-md-6">
            <label className="form-label small mb-1">Date Range</label>
            <select className="form-select" value={dateRange} onChange={(e) => setDateRange(e.target.value)}>
              {(lookups?.dateRanges ?? ['All', 'Current Month', 'Current Year']).map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div className="col-12">
            <label className="form-label small mb-1">Person Types</label>
            <div className="rpt-toggles">
              {(lookups?.personTypes ?? DEFAULT_TYPES).map((type) => (
                <ReportToggle
                  key={type}
                  id={`personType-${type}`}
                  label={type}
                  checked={types.includes(type)}
                  onChange={() => toggleType(type)}
                />
              ))}
            </div>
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
          title="Persons Report"
          subtitle={
            <>
              Branch <strong>{branchName || 'All branches'}</strong> · {dateRange} · {typesLabel}
            </>
          }
          icon={UsersRound}
        >
          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Persons" value={rows.length} tone="primary" />
              <ReportStat label="With Phone" value={withPhone} tone="success" />
              <ReportStat label="Without Phone" value={rows.length - withPhone} tone="warning" />
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="is-center">S.No</th>
                  <th>Name</th>
                  <th>Address</th>
                  <th>Code</th>
                  <th>S/o or D/o</th>
                  <th>Phone</th>
                  <th className="text-center">Type (M/A/G/S)</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={7}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No persons found for the selected filters."
                />
                {!loading &&
                  rows.map((row, idx) => (
                    <tr key={`${row.code}-${idx}`}>
                      <td className="is-center">{idx + 1}</td>
                      <td className="fw-semibold">{row.personName}</td>
                      <td>{row.address || '—'}</td>
                      <td>{row.code}</td>
                      <td>{row.soDo || '—'}</td>
                      <td>{row.phone || '—'}</td>
                      <td className="text-center">
                        {row.activity ? <span className="rpt-pill">{row.activity}</span> : '—'}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and person types above, then click Generate to view the persons report." />
      )}
    </div>
  );
}
