import { ArrowLeft, Pencil } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { costCenterApi, type CostCenterDetail } from '../../services/costCenterService';
import '../../styles/employee-form.css';
import '../../styles/employee-list.css';

type TabKey =
  | 'overview'
  | 'organization'
  | 'budget'
  | 'expense'
  | 'income'
  | 'ledger'
  | 'budgetVsActual'
  | 'history';

const TABS: Array<{ key: TabKey; label: string }> = [
  { key: 'overview', label: 'Overview' },
  { key: 'organization', label: 'Organization Mapping' },
  { key: 'budget', label: 'Budget Details' },
  { key: 'expense', label: 'Expense Transactions' },
  { key: 'income', label: 'Income Transactions' },
  { key: 'ledger', label: 'Account Ledger' },
  { key: 'budgetVsActual', label: 'Budget vs Actual Report' },
  { key: 'history', label: 'Activity History' },
];

const money = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '-'
    : value.toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
      });

const yesNo = (value: boolean) => (value ? 'Yes' : 'No');

const Info = ({ label, value }: { label: string; value: ReactNode }) => (
  <div className="col-md-4 mb-3">
    <div className="text-muted small">{label}</div>
    <div className="fw-semibold">{value || '-'}</div>
  </div>
);

const EmptyState = ({ message }: { message: string }) => (
  <div className="text-muted py-4 text-center">{message}</div>
);

export default function CostCenterProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [detail, setDetail] = useState<CostCenterDetail | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TabKey>('overview');

  useEffect(() => {
    const costCenterId = Number(id);
    if (!Number.isInteger(costCenterId) || costCenterId < 1) {
      setError('Invalid cost center.');
      setLoading(false);
      return;
    }

    void costCenterApi
      .get(costCenterId)
      .then((data) => setDetail(data))
      .catch((err: unknown) => {
        setError(
          ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
            'Unable to load cost center profile.'
        );
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <div className="text-muted p-4"><div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div></div>;
  }

  if (error || !detail) {
    return (
      <div className="p-4">
        <div className="alert alert-danger">{error || 'Cost center not found'}</div>
        <button
          type="button"
          className="btn btn-outline-secondary"
          onClick={() => navigate('/masters/cost-centers')}
        >
          Back to list
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary me-2"
            onClick={() => navigate('/masters/cost-centers')}
          >
            <ArrowLeft size={14} className="me-1" />
            Back
          </button>
          <h2 className="h4 mb-0">
            {detail.costCenterName}{' '}
            <span className="text-muted fs-6">({detail.costCenterCode})</span>
          </h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">
            {detail.costCenterType} · {detail.companyName ?? 'Chit Solution'} · {detail.status}
          </p>
        </div>
        <div className="page-header-actions">
          <button
            type="button"
            className="btn btn-outline-primary btn-sm"
            onClick={() =>
              navigate('/masters/cost-centers', {
                state: { openEditId: detail.costCenterId },
              })
            }
          >
            <Pencil size={14} className="me-1" />
            Edit
          </button>
        </div>
      </div>

      <ul className="nav nav-tabs mb-3">
        {TABS.map((item) => (
          <li className="nav-item" key={item.key}>
            <button
              type="button"
              className={`nav-link ${tab === item.key ? 'active' : ''}`}
              onClick={() => setTab(item.key)}
            >
              {item.label}
            </button>
          </li>
        ))}
      </ul>

      <div className="role-table-wrap p-3">
        {tab === 'overview' ? (
          <div className="row">
            <Info label="Cost Center Code" value={detail.costCenterCode} />
            <Info label="Cost Center Name" value={detail.costCenterName} />
            <Info label="Short Name" value={detail.shortName} />
            <Info label="Type" value={detail.costCenterType} />
            <Info
              label="Parent Cost Center"
              value={
                detail.parentCostCenterName
                  ? `${detail.parentCostCenterCode ?? ''} ${detail.parentCostCenterName}`.trim()
                  : '-'
              }
            />
            <Info label="Nature" value={detail.costCenterNature} />
            <Info label="Effective From" value={detail.effectiveFrom} />
            <Info label="Effective To" value={detail.effectiveTo} />
            <Info label="Status" value={detail.status} />
            <Info label="Description" value={detail.description} />
            <Info label="Display Order" value={detail.displayOrder} />
            <Info label="System Cost Center" value={yesNo(detail.isSystemCostCenter)} />
            <div className="col-12 mt-2">
              <h6 className="mb-2">Child Cost Centers</h6>
              {detail.childCostCenters.length === 0 ? (
                <EmptyState message="No child cost centers." />
              ) : (
                <div className="table-responsive">
                  <table className="table table-sm align-middle mb-0">
                    <thead>
                      <tr>
                        <th>Code</th>
                        <th>Name</th>
                        <th>Type</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detail.childCostCenters.map((child) => (
                        <tr key={child.costCenterId}>
                          <td>{child.costCenterCode}</td>
                          <td>{child.costCenterName}</td>
                          <td>{child.costCenterType}</td>
                          <td>{child.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ) : null}

        {tab === 'organization' ? (
          <div className="row">
            <Info label="Company" value={detail.companyName} />
            <Info label="Branch" value={detail.branchName} />
            <Info label="Department" value={detail.departmentName} />
            <Info label="Reporting Manager" value={detail.reportingManagerName} />
            <Info label="Responsible Person" value={detail.responsiblePersonName} />
            <Info label="Parent Cost Center" value={detail.parentCostCenterName} />
          </div>
        ) : null}

        {tab === 'budget' ? (
          <div className="row">
            <Info label="Budget Applicable" value={yesNo(detail.budgetApplicable)} />
            <Info label="Budget Period" value={detail.budgetPeriod} />
            <Info label="Budget Amount" value={money(detail.budgetAmount)} />
            <Info label="Allow Budget Exceed" value={yesNo(detail.allowBudgetExceed)} />
            <Info
              label="Budget Exceed Limit (%)"
              value={
                detail.budgetExceedLimitPercent === null
                  ? '-'
                  : `${detail.budgetExceedLimitPercent}%`
              }
            />
            <Info label="Actual Expense" value={money(detail.actualExpense)} />
            <Info label="Budget Balance" value={money(detail.budgetBalance)} />
            <Info
              label="Default Account Group"
              value={detail.defaultAccountGroupName}
            />
            <Info
              label="Default Account"
              value={
                detail.defaultAccountCode
                  ? `${detail.defaultAccountCode} — ${detail.defaultAccountName}`
                  : detail.defaultAccountName
              }
            />
            <Info
              label="Cost Category Applicable"
              value={yesNo(detail.costCategoryApplicable)}
            />
            <Info
              label="Allow Transaction Posting"
              value={yesNo(detail.allowTransactionPosting)}
            />
            <Info label="Require Approval" value={yesNo(detail.requireApproval)} />
            <Info label="Require Remarks" value={yesNo(detail.requireRemarks)} />
            <Info
              label="Require Supporting Documents"
              value={yesNo(detail.requireSupportingDocuments)}
            />
            <Info label="Include in MIS Reports" value={yesNo(detail.includeInMisReports)} />
          </div>
        ) : null}

        {tab === 'expense' ? (
          <EmptyState message="Expense transactions will appear here once vouchers are posted against this cost center." />
        ) : null}

        {tab === 'income' ? (
          <EmptyState message="Income transactions will appear here once receipts are posted against this cost center." />
        ) : null}

        {tab === 'ledger' ? (
          <EmptyState message="Account ledger entries linked to this cost center will appear here." />
        ) : null}

        {tab === 'budgetVsActual' ? (
          <div className="row">
            <Info
              label="Budget Amount"
              value={money(detail.budgetVsActual.budgetAmount)}
            />
            <Info
              label="Actual Expense"
              value={money(detail.budgetVsActual.actualExpense)}
            />
            <Info
              label="Actual Income"
              value={money(detail.budgetVsActual.actualIncome)}
            />
            <Info label="Variance" value={money(detail.budgetVsActual.variance)} />
            <div className="col-12">
              <EmptyState message="Detailed budget vs actual report will be available after transaction posting goes live." />
            </div>
          </div>
        ) : null}

        {tab === 'history' ? (
          detail.statusHistory.length === 0 ? (
            <EmptyState message="No activity history yet." />
          ) : (
            <div className="table-responsive">
              <table className="table table-sm align-middle mb-0">
                <thead>
                  <tr>
                    <th>When</th>
                    <th>From</th>
                    <th>To</th>
                    <th>Remarks</th>
                    <th>Changed By</th>
                  </tr>
                </thead>
                <tbody>
                  {detail.statusHistory.map((item) => (
                    <tr key={item.historyId}>
                      <td>{item.changedAt}</td>
                      <td>{item.fromStatus ?? '-'}</td>
                      <td>{item.toStatus}</td>
                      <td>{item.remarks ?? '-'}</td>
                      <td>{item.changedBy ?? '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : null}
      </div>
    </div>
  );
}
