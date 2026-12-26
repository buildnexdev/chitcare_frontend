/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the cost center profile page for the cost centers.
 */
import { List, Pencil, Target } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { masterStatusClass } from '../../components/masters/MasterCrudList';
import { MasterFormShell, MasterFormState } from '../../components/masters/MasterForm';
import { costCenterApi, type CostCenterDetail } from '../../services/costCenterService';
import { StatusBadge, StatusValue } from '../../components/ui';
import '../../styles/enrollment-list.css';

const LIST_PATH = '/masters/cost-centers';

/*
 * This function is used to define the TabKey type.
*/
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

/*
 * This function is used to define the money type.
*/
const money = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '-'
    : value.toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
      });

/*
 * This function is used to define the yesNo type.
*/
const yesNo = (value: boolean) => (value ? 'Yes' : 'No');

/*
 * This function is used to define the Info type.
*/
const Info = ({ label, value }: { label: string; value: ReactNode }) => (
  <div className="col-12 col-sm-6 col-lg-4 mb-2">
    <div className="mc-info">
      <span>{label}</span>
      <strong>{value || '-'}</strong>
    </div>
  </div>
);

/*
 * This function is used to define the EmptyState type.
*/
const EmptyState = ({ message }: { message: string }) => (
  <div className="sc-table-empty py-4 text-center">{message}</div>
);

/*
 * This function is used to define the CostCenterProfilePage type.
*/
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

  if (loading || error || !detail) {
    return (
      <MasterFormShell
        icon={<Target size={18} />}
        title="Cost Center Profile"
        listPath={LIST_PATH}
      >
        <MasterFormState
          loading={loading}
          error={loading ? null : error || 'Cost center not found'}
        />
      </MasterFormShell>
    );
  }

  return (
    <div className="sc-page">
      <section className="sc-card">
        <header className="sc-head">
          <span className="lv-head-icon" aria-hidden="true">
            <Target size={18} />
          </span>
          <div className="sc-head-text">
            <h1 className="sc-title">
              {detail.costCenterName}{' '}
              <span className="mc-badge is-muted align-middle">{detail.costCenterCode}</span>
            </h1>
            <p className="sc-subtitle">
              {detail.costCenterType} · {detail.companyName ?? 'Chit Solution'} ·{' '}
              <span className={`enr-status ${masterStatusClass(detail.status)}`}>
                {detail.status}
              </span>
            </p>
          </div>
          <div className="d-flex gap-2">
            <button
              type="button"
              className="sc-btn sc-btn--list"
              onClick={() => navigate(LIST_PATH)}
            >
              <List size={15} />
              <span>Go To List</span>
            </button>
            <button
              type="button"
              className="sc-btn sc-btn--soft-primary"
              onClick={() => navigate(`${LIST_PATH}/${detail.costCenterId}/edit`)}
            >
              <Pencil size={15} />
              <span>Edit</span>
            </button>
          </div>
        </header>

        <nav className="mc-tabs" role="tablist">
          {TABS.map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={tab === item.key}
              className={`mc-tab${tab === item.key ? ' is-active' : ''}`}
              onClick={() => setTab(item.key)}
            >
              {item.label}
            </button>
          ))}
        </nav>

      <div className="sc-section">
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
              <h6 className="sc-section-title mt-2">Child Cost Centers</h6>
              {detail.childCostCenters.length === 0 ? (
                <EmptyState message="No child cost centers." />
              ) : (
                <div className="sc-table-wrap">
                  <table className="sc-table">
                    <thead>
                      <tr>
                        <th className="is-center">S.No</th>
                  <th>Code</th>
                        <th>Name</th>
                        <th>Type</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detail.childCostCenters.map((child, index) => (
                        <tr key={child.costCenterId}>
                      <td className="is-center">{index + 1}</td>
                          <td>{child.costCenterCode}</td>
                          <td>{child.costCenterName}</td>
                          <td>{child.costCenterType}</td>
                          <td><StatusBadge>{child.status}</StatusBadge></td>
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
            <div className="sc-table-wrap">
              <table className="sc-table">
                <thead>
                  <tr>
                    <th className="is-center">S.No</th>
                  <th>When</th>
                    <th>From</th>
                    <th>To</th>
                    <th>Remarks</th>
                    <th>Changed By</th>
                  </tr>
                </thead>
                <tbody>
                  {detail.statusHistory.map((item, index) => (
                    <tr key={item.historyId}>
                      <td className="is-center">{index + 1}</td>
                      <td>{item.changedAt}</td>
                      <td><StatusValue value={item.fromStatus} /></td>
                      <td><StatusValue value={item.toStatus} /></td>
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
      </section>
    </div>
  );
}
