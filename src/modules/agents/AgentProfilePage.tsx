/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the agent profile page for the agents.
 */
import { ArrowLeft } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { agentApi, type AgentDetail } from '../../services/agentService';
import { StatusBadge, StatusValue } from '../../components/ui';
import '../../styles/employee-form.css';
import '../../styles/employee-list.css';

/*
 * This function is used to define the TabKey type.
*/
type TabKey =
  | 'overview'
  | 'personal'
  | 'assignments'
  | 'members'
  | 'chitGroups'
  | 'collection'
  | 'commission'
  | 'bank'
  | 'documents'
  | 'audit';

const TABS: Array<{ key: TabKey; label: string }> = [
  { key: 'overview', label: 'Overview' },
  { key: 'personal', label: 'Personal Details' },
  { key: 'assignments', label: 'Branch & Area Assignments' },
  { key: 'members', label: 'Members' },
  { key: 'chitGroups', label: 'Chit Groups' },
  { key: 'collection', label: 'Collection History' },
  { key: 'commission', label: 'Commission History' },
  { key: 'bank', label: 'Bank Details' },
  { key: 'documents', label: 'Documents' },
  { key: 'audit', label: 'Activity & Audit History' },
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
 * This function is used to define the Info type.
*/
const Info = ({ label, value }: { label: string; value: ReactNode }) => (
  <div className="col-md-4 mb-3">
    <div className="text-muted small">{label}</div>
    <div className="fw-semibold">{value || '-'}</div>
  </div>
);

/*
 * This function is used to define the AgentProfilePage type.
*/
export default function AgentProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [detail, setDetail] = useState<AgentDetail | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TabKey>('overview');

  useEffect(() => {
    const agentId = Number(id);
    if (!Number.isInteger(agentId) || agentId < 1) {
      setError('Invalid agent.');
      setLoading(false);
      return;
    }

    void agentApi
      .get(agentId)
      .then((data) => setDetail(data))
      .catch((err: unknown) => {
        setError(
          ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
            'Unable to load agent profile.'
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
        <div className="alert alert-danger">{error || 'Agent not found'}</div>
        <button
          type="button"
          className="btn btn-outline-secondary"
          onClick={() => navigate('/masters/agent-management')}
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
            onClick={() => navigate('/masters/agent-management')}
          >
            <ArrowLeft size={14} className="me-1" />
            Back
          </button>
          <h2 className="h4 mb-0">
            {detail.agentName}{' '}
            <span className="text-muted fs-6">({detail.agentCode})</span>
          </h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">
            {detail.branchName ?? 'No branch'} · {detail.agentStatus} · KYC {detail.kycStatus}
          </p>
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
            <Info label="Agent Code" value={detail.agentCode} />
            <Info label="Agent Name" value={detail.agentName} />
            <Info label="Mobile" value={detail.mobileNumber} />
            <Info label="Branch" value={detail.branchName} />
            <Info label="Assigned Areas" value={detail.assignedAreas} />
            <Info label="Assigned Routes" value={detail.assignedRoutes} />
            <Info label="Total Members" value={detail.totalMembers} />
            <Info label="Active Chit Groups" value={detail.activeChitGroups} />
            <Info label="Collection Amount" value={money(detail.collectionAmount)} />
            <Info label="Commission" value={money(detail.commission)} />
            <Info label="KYC Status" value={detail.kycStatus} />
            <Info label="Agent Status" value={detail.agentStatus} />
          </div>
        ) : null}

        {tab === 'personal' ? (
          <div className="row">
            <Info label="Type" value={detail.agentType} />
            <Info label="Father / Husband" value={detail.fatherHusbandName} />
            <Info label="Gender" value={detail.gender} />
            <Info label="Date of Birth" value={detail.dateOfBirth} />
            <Info label="Marital Status" value={detail.maritalStatus} />
            <Info label="Alternate Mobile" value={detail.alternateMobile} />
            <Info label="Email" value={detail.email} />
            <Info label="Joining Date" value={detail.joiningDate} />
            <Info label="Address" value={detail.address.addressLine1} />
            <Info label="City" value={detail.address.city} />
            <Info label="District" value={detail.address.district} />
            <Info label="State" value={detail.address.state} />
            <Info label="Pincode" value={detail.address.pincode} />
            <Info label="PAN" value={detail.kyc.panMasked} />
            <Info label="Aadhaar" value={detail.kyc.aadhaarMasked} />
            <Info label="Police Verification" value={detail.kyc.policeVerification} />
          </div>
        ) : null}

        {tab === 'assignments' ? (
          <>
            <div className="row mb-3">
              <Info label="Current Branch" value={detail.assignment.branchName} />
              <Info label="Department" value={detail.assignment.departmentName} />
              <Info label="Start Date" value={detail.assignment.assignmentStartDate} />
              <Info label="End Date" value={detail.assignment.assignmentEndDate} />
              <Info
                label="Collection Responsibility"
                value={detail.assignment.collectionResponsibility ? 'Yes' : 'No'}
              />
            </div>
            <h6 className="mb-2">Areas</h6>
            <ul>
              {detail.assignment.areas.length === 0 ? (
                <li className="text-muted">No areas assigned</li>
              ) : (
                detail.assignment.areas.map((area) => (
                  <li key={area.areaId}>
                    {area.areaCode} — {area.areaName}
                  </li>
                ))
              )}
            </ul>
            <h6 className="mb-2 mt-3">Routes</h6>
            <ul>
              {detail.assignment.routes.length === 0 ? (
                <li className="text-muted">No routes assigned</li>
              ) : (
                detail.assignment.routes.map((route) => (
                  <li key={route.routeId}>
                    {route.routeCode} — {route.routeName}
                  </li>
                ))
              )}
            </ul>
            <h6 className="mb-2 mt-3">Assignment History</h6>
            <div className="table-responsive">
              <table className="table table-sm">
                <thead>
                  <tr>
                    <th className="is-center">S.No</th>
                  <th>Branch</th>
                    <th>Department</th>
                    <th>Start</th>
                    <th>End</th>
                    <th>Current</th>
                  </tr>
                </thead>
                <tbody>
                  {detail.assignments.map((item, index) => (
                    <tr key={item.assignmentId}>
                      <td className="is-center">{index + 1}</td>
                      <td>{item.branchName}</td>
                      <td>{item.departmentName ?? '-'}</td>
                      <td>{item.assignmentStartDate}</td>
                      <td>{item.assignmentEndDate ?? '-'}</td>
                      <td>{item.isCurrent ? 'Yes' : 'No'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : null}

        {tab === 'members' ? (
          <div className="table-responsive">
            <table className="table table-sm align-middle">
              <thead>
                <tr>
                  <th className="is-center">S.No</th>
                  <th>Code</th>
                  <th>Name</th>
                  <th>Mobile</th>
                  <th>Status</th>
                  <th>Registered</th>
                </tr>
              </thead>
              <tbody>
                {detail.members.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-muted text-center">
                      No linked members
                    </td>
                  </tr>
                ) : (
                  detail.members.map((member, index) => (
                    <tr key={member.memberId}>
                      <td className="is-center">{index + 1}</td>
                      <td>{member.memberCode}</td>
                      <td>{member.memberName}</td>
                      <td>{member.mobileNumber}</td>
                      <td><StatusBadge>{member.status}</StatusBadge></td>
                      <td>{member.registrationDate ?? '-'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : null}

        {tab === 'chitGroups' ? (
          <div className="table-responsive">
            <table className="table table-sm align-middle">
              <thead>
                <tr>
                  <th className="is-center">S.No</th>
                  <th>Code</th>
                  <th>Name</th>
                  <th>Status</th>
                  <th>Start Date</th>
                </tr>
              </thead>
              <tbody>
                {detail.chitGroups.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-muted text-center">
                      No linked chit groups
                    </td>
                  </tr>
                ) : (
                  detail.chitGroups.map((group, index) => (
                    <tr key={group.groupId}>
                      <td className="is-center">{index + 1}</td>
                      <td>{group.groupCode}</td>
                      <td>{group.groupName}</td>
                      <td><StatusBadge>{group.groupStatus}</StatusBadge></td>
                      <td>{group.groupStartDate ?? '-'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : null}

        {tab === 'collection' || tab === 'commission' ? (
          <div className="table-responsive">
            <table className="table table-sm align-middle">
              <thead>
                <tr>
                  <th className="is-center">S.No</th>
                  <th>Period From</th>
                  <th>Period To</th>
                  <th>Collection</th>
                  <th>Commission</th>
                  <th>Type</th>
                  <th>Remarks</th>
                </tr>
              </thead>
              <tbody>
                {(tab === 'collection' ? detail.collectionHistory : detail.commissionHistory)
                  .length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-muted text-center">
                      No history yet
                    </td>
                  </tr>
                ) : (
                  (tab === 'collection' ? detail.collectionHistory : detail.commissionHistory).map(
                    (item, index) => (
                      <tr key={item.historyId}>
                      <td className="is-center">{index + 1}</td>
                        <td>{item.periodFrom ?? '-'}</td>
                        <td>{item.periodTo ?? '-'}</td>
                        <td>{money(item.collectionAmount)}</td>
                        <td>{money(item.commissionAmount)}</td>
                        <td>{item.commissionType ?? '-'}</td>
                        <td>{item.remarks ?? '-'}</td>
                      </tr>
                    )
                  )
                )}
              </tbody>
            </table>
          </div>
        ) : null}

        {tab === 'bank' ? (
          <div className="row">
            <Info label="Account Holder" value={detail.bank.accountHolderName} />
            <Info label="Bank Name" value={detail.bank.bankName} />
            <Info label="Branch Name" value={detail.bank.branchName} />
            <Info label="Account Number" value={detail.bank.accountNumberMasked} />
            <Info label="IFSC" value={detail.bank.ifscCode} />
            <Info label="Account Type" value={detail.bank.accountType} />
            <Info label="Verification" value={detail.bank.bankVerificationStatus} />
            <Info label="Cancelled Cheque" value={detail.bank.cancelledChequeFileName} />
            <Info label="Commission Type" value={detail.commission.commissionType} />
            <Info
              label="Collection Commission %"
              value={detail.commission.collectionCommissionPercent}
            />
            <Info label="Effective Date" value={detail.commission.commissionEffectiveDate} />
            <Info label="Basis" value={detail.commission.commissionCalculationBasis} />
          </div>
        ) : null}

        {tab === 'documents' ? (
          <div className="table-responsive">
            <table className="table table-sm">
              <thead>
                <tr>
                  <th className="is-center">S.No</th>
                  <th>Type</th>
                  <th>File</th>
                  <th>Status</th>
                  <th>Uploaded</th>
                </tr>
              </thead>
              <tbody>
                {detail.documents.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-muted text-center">
                      No documents
                    </td>
                  </tr>
                ) : (
                  detail.documents.map((doc, index) => (
                    <tr key={doc.documentId}>
                      <td className="is-center">{index + 1}</td>
                      <td>{doc.documentType}</td>
                      <td>{doc.fileName}</td>
                      <td><StatusBadge>{doc.status}</StatusBadge></td>
                      <td>{doc.uploadedAt ?? '-'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : null}

        {tab === 'audit' ? (
          <div className="table-responsive">
            <table className="table table-sm">
              <thead>
                <tr>
                  <th className="is-center">S.No</th>
                  <th>From</th>
                  <th>To</th>
                  <th>Remarks</th>
                  <th>Changed At</th>
                </tr>
              </thead>
              <tbody>
                {detail.statusHistory.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-muted text-center">
                      No status history
                    </td>
                  </tr>
                ) : (
                  detail.statusHistory.map((item, index) => (
                    <tr key={item.historyId}>
                      <td className="is-center">{index + 1}</td>
                      <td><StatusValue value={item.fromStatus} /></td>
                      <td><StatusValue value={item.toStatus} /></td>
                      <td>{item.remarks ?? '-'}</td>
                      <td>{item.changedAt ?? '-'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>
    </div>
  );
}
