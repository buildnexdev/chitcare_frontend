import { List, Save, Trash2, UserRound, Users, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { memberApi, type MemberDetail, type MemberListRecord } from '../../services/memberService';
import { selfChitApi, type SelfChitPerson } from '../../services/selfChitService';
import { getApiMessage } from '../../services/apiEnvelope';
import '../../styles/employee-form.css';

const LIST_PATH = '/masters/members/self-chit-entry-list';

type FormMode = 'create' | 'edit' | 'view';

type SelfChitFormPageProps = {
  mode: FormMode;
  selfChitId?: number;
};

const addressFromDetail = (member: MemberDetail | null) => {
  if (!member?.addresses?.length) return '';
  const preferred =
    member.addresses.find((item) => item.addressType === 'Residential') ??
    member.addresses.find((item) => item.addressType === 'Correspondence') ??
    member.addresses[0];
  return [
    preferred.addressLine1,
    preferred.addressLine2,
    preferred.city,
    preferred.district,
    preferred.state,
    preferred.pincode,
  ]
    .filter(Boolean)
    .join(', ');
};

const toPerson = (member: MemberListRecord, addressText = ''): SelfChitPerson => ({
  memberId: member.memberId,
  memberCode: member.memberCode,
  memberName: member.memberName,
  fatherHusbandName: member.fatherHusbandName ?? null,
  mobileNumber: member.mobileNumber,
  place: member.place ?? member.areaName ?? null,
  addressText: addressText || null,
});

export default function SelfChitFormPage({ mode, selfChitId }: SelfChitFormPageProps) {
  const navigate = useNavigate();
  const readOnly = mode === 'view';
  const isEdit = mode === 'edit' || mode === 'view';

  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [members, setMembers] = useState<MemberListRecord[]>([]);
  const [branchId, setBranchId] = useState('');
  const [primaryMemberId, setPrimaryMemberId] = useState('');
  const [primaryInfo, setPrimaryInfo] = useState<{ name: string; address: string } | null>(null);
  const [pickerMemberId, setPickerMemberId] = useState('');
  const [persons, setPersons] = useState<SelfChitPerson[]>([]);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const title =
    mode === 'view' ? 'View Self Chit' : mode === 'edit' ? 'Edit Self Chit Entry' : 'Self Chit Entry';

  const loadLookups = useCallback(async () => {
    try {
      const [branchResult, memberResult] = await Promise.all([
        branchApi.list({ page: 1, pageSize: 200 }),
        memberApi.list({ page: 1, pageSize: 500, status: 'Active' }),
      ]);
      setBranches(branchResult.data);
      setMembers(memberResult.data);
    } catch {
      setBranches([]);
      setMembers([]);
    }
  }, []);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    if (!isEdit || !selfChitId || Number.isNaN(selfChitId)) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    void (async () => {
      try {
        const record = await selfChitApi.get(selfChitId);
        if (cancelled) return;
        setBranchId(String(record.branchId));
        setPrimaryMemberId(String(record.primaryMemberId));
        setPrimaryInfo({
          name: record.primaryMemberName ?? '—',
          address: record.primaryAddressText ?? '',
        });
        setPersons(record.persons ?? []);
      } catch (err: unknown) {
        if (!cancelled) setError(getApiMessage(err, 'Unable to load self chit.'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, selfChitId]);

  useEffect(() => {
    if (!primaryMemberId) {
      setPrimaryInfo(null);
      return;
    }
    let cancelled = false;
    const listed = members.find((item) => String(item.memberId) === primaryMemberId);
    void (async () => {
      try {
        const detail = await memberApi.get(Number(primaryMemberId));
        if (cancelled) return;
        setPrimaryInfo({
          name: detail.memberName,
          address: addressFromDetail(detail),
        });
        setBranchId((current) => current || (detail.branchId ? String(detail.branchId) : ''));
      } catch {
        if (!cancelled) {
          setPrimaryInfo({
            name: listed?.memberName ?? '—',
            address: '',
          });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [primaryMemberId, members]);

  const availablePickerMembers = useMemo(
    () =>
      members.filter(
        (member) =>
          String(member.memberId) !== primaryMemberId &&
          !persons.some((person) => person.memberId === member.memberId)
      ),
    [members, persons, primaryMemberId]
  );

  const addPerson = () => {
    if (!pickerMemberId) {
      window.alert('Select a subscriber to add.');
      return;
    }
    const member = members.find((item) => String(item.memberId) === pickerMemberId);
    if (!member) return;
    setPersons((current) => [...current, toPerson(member)]);
    setPickerMemberId('');
  };

  const clearPicker = () => setPickerMemberId('');

  const removePerson = (memberId: number) => {
    if (readOnly) return;
    setPersons((current) => current.filter((person) => person.memberId !== memberId));
  };

  const handleSave = async () => {
    if (readOnly) return;
    if (!branchId) {
      setError('Select a branch (taken from the self chit person when available).');
      return;
    }
    if (!primaryMemberId) {
      setError('Select the self chit person.');
      return;
    }
    if (!persons.length) {
      setError('Add at least one subscriber using Add Self Chit.');
      return;
    }

    setSaving(true);
    setError(null);
    const payload = {
      branchId: Number(branchId),
      primaryMemberId: Number(primaryMemberId),
      memberIds: persons.map((person) => person.memberId),
    };

    try {
      if (mode === 'edit' && selfChitId) {
        await selfChitApi.update(selfChitId, payload);
      } else {
        await selfChitApi.create(payload);
      }
      navigate(LIST_PATH);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to save self chit.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="emp-page">
        <div className="role-table-wrap p-4 text-muted"><div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div></div>
      </div>
    );
  }

  return (
    <div className="emp-page">
      <div className="emp-page-header d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h1 className="h4 mb-1">{title}</h1>
          <p className="text-muted small mb-0">
            Select the self chit person, add subscribers with Add Self Chit, then Save.
          </p>
        </div>
        <Link to={LIST_PATH} className="btn btn-outline-secondary d-inline-flex align-items-center gap-2">
          <List size={15} />
          Go To List
        </Link>
      </div>

      {error ? <div className="alert alert-danger py-2">{error}</div> : null}

      <div className="role-table-wrap p-3 mb-3">
        <h2 className="h6 text-uppercase fw-bold mb-3 d-flex align-items-center gap-2">
          <UserRound size={16} className="text-primary" />
          Self Chits
        </h2>

        <div className="branch-form-section mb-4">
          <div className="branch-form-section-title">Self Chit Person &amp; Member Information</div>
          <div className="row g-3">
            <div className="col-lg-6">
              <label className="form-label branch-form-label">
                Subscriber <span className="req">*</span>
              </label>
              <select
                className="form-select"
                value={primaryMemberId}
                disabled={readOnly || mode === 'edit'}
                onChange={(event) => {
                  setPrimaryMemberId(event.target.value);
                  setPersons((current) =>
                    current.filter((person) => String(person.memberId) !== event.target.value)
                  );
                }}
              >
                <option value="">Select self chit person</option>
                {members.map((member) => (
                  <option key={member.memberId} value={String(member.memberId)}>
                    {member.memberCode} — {member.memberName}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-lg-6">
              <label className="form-label branch-form-label">Member Information</label>
              <div className="border rounded p-3 bg-light" style={{ minHeight: 88 }}>
                {primaryInfo ? (
                  <>
                    <div className="fw-semibold text-danger">{primaryInfo.name}</div>
                    <div className="small text-danger mt-1">
                      {primaryInfo.address || 'Address not available'}
                    </div>
                  </>
                ) : (
                  <div className="text-muted small">Select a subscriber to view details.</div>
                )}
              </div>
            </div>
            <div className="col-md-4">
              <label className="form-label branch-form-label">
                Branch <span className="req">*</span>
              </label>
              <select
                className="form-select"
                value={branchId}
                disabled={readOnly}
                onChange={(event) => setBranchId(event.target.value)}
              >
                <option value="">Select branch</option>
                {branches.map((branch) => (
                  <option key={branch.branchID} value={String(branch.branchID)}>
                    {branch.branchName}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {!readOnly ? (
          <div className="branch-form-section mb-4">
            <div className="branch-form-section-title">Person Selection</div>
            <p className="small text-muted mb-2">
              Enter the self chit person details above and use Add Self Chit for adding subscribers
              into self chit.
            </p>
            <div className="row g-2 align-items-end">
              <div className="col-md-8">
                <label className="form-label branch-form-label">Subscriber</label>
                <select
                  className="form-select"
                  value={pickerMemberId}
                  onChange={(event) => setPickerMemberId(event.target.value)}
                >
                  <option value="">Select subscriber</option>
                  {availablePickerMembers.map((member) => (
                    <option key={member.memberId} value={String(member.memberId)}>
                      {member.memberCode} — {member.memberName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-md-4 d-flex flex-wrap gap-2">
                <button type="button" className="btn btn-primary" onClick={addPerson}>
                  Add Self Chit
                </button>
                <button type="button" className="btn btn-outline-secondary" onClick={clearPicker}>
                  Clear
                </button>
              </div>
            </div>
          </div>
        ) : null}

        <div className="branch-form-section">
          <div className="branch-form-section-title d-flex align-items-center gap-2">
            <Users size={15} />
            Person Information
          </div>
          <div className="table-responsive">
            <table className="table table-sm table-bordered align-middle mb-0">
              <thead className="table-secondary">
                <tr>
                  {!readOnly ? <th style={{ width: 90 }}>Operations</th> : null}
                  <th>Name</th>
                  <th>S/D D/O</th>
                  <th>Place</th>
                  <th>Phone</th>
                </tr>
              </thead>
              <tbody>
                {persons.length === 0 ? (
                  <tr>
                    <td colSpan={readOnly ? 4 : 5} className="text-center text-muted py-4">
                      No subscribers added yet.
                    </td>
                  </tr>
                ) : (
                  persons.map((person, index) => (
                    <tr key={person.memberId} className={index % 2 ? 'table-warning' : undefined}>
                      {!readOnly ? (
                        <td>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger d-inline-flex align-items-center gap-1"
                            onClick={() => removePerson(person.memberId)}
                          >
                            <Trash2 size={13} />
                            Delete
                          </button>
                        </td>
                      ) : null}
                      <td>{person.memberName ?? '—'}</td>
                      <td>{person.fatherHusbandName ?? '—'}</td>
                      <td>{person.place ?? '—'}</td>
                      <td>{person.mobileNumber ?? '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="d-flex flex-wrap justify-content-center gap-2 mt-4 pt-3 border-top">
          {!readOnly ? (
            <button
              type="button"
              className="btn btn-success d-inline-flex align-items-center gap-2"
              disabled={saving}
              onClick={() => void handleSave()}
            >
              <Save size={15} />
              {saving ? 'Saving…' : 'Save'}
            </button>
          ) : null}
          <button
            type="button"
            className="btn btn-outline-secondary d-inline-flex align-items-center gap-2"
            onClick={() => navigate(LIST_PATH)}
          >
            <X size={15} />
            Cancel
          </button>
          <Link to={LIST_PATH} className="btn btn-outline-primary d-inline-flex align-items-center gap-2">
            <List size={15} />
            GoToList
          </Link>
        </div>
      </div>
    </div>
  );
}
