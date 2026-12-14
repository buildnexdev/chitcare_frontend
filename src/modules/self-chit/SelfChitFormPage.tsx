/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the self chit form page.
 */
import {
  Building2,
  Eraser,
  List,
  MapPin,
  Plus,
  Save,
  Search,
  Trash2,
  UserPlus,
  UserRound,
  Users,
  UsersRound,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { IconField, notifySuccess, notifyWarning } from '../../components/ui';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { memberApi, type MemberDetail, type MemberListRecord } from '../../services/memberService';
import { selfChitApi, type SelfChitPerson } from '../../services/selfChitService';
import { getApiMessage } from '../../services/apiEnvelope';
import '../../styles/employee-form.css';
import '../../styles/chit-group-list.css';
import '../../styles/list-views.css';
import '../../styles/self-chit-form.css';

const LIST_PATH = '/masters/members/self-chit-entry-list';

/*
 * This function is used to define the FormMode type.
*/
type FormMode = 'create' | 'edit' | 'view';

/*
 * This function is used to define the SelfChitFormPageProps type.
*/
type SelfChitFormPageProps = {
  mode: FormMode;
  selfChitId?: number;
};

/*
 * This function is used to define the addressFromDetail type.
*/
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

/*
 * This function is used to define the toPerson type.
*/
const toPerson = (member: MemberListRecord, addressText = ''): SelfChitPerson => ({
  memberId: member.memberId,
  memberCode: member.memberCode,
  memberName: member.memberName,
  fatherHusbandName: member.fatherHusbandName ?? null,
  mobileNumber: member.mobileNumber,
  place: member.place ?? member.areaName ?? null,
  addressText: addressText || null,
});

const MEMBER_PAGE_SIZE = 100;

/*
 * This function is used to define the loadAllActiveMembers type.
*/
const loadAllActiveMembers = async () => {
  const first = await memberApi.list({ page: 1, pageSize: MEMBER_PAGE_SIZE, status: 'Active' });
  const all = [...first.data];
  const pages = Math.ceil((first.total ?? 0) / MEMBER_PAGE_SIZE);
  for (let page = 2; page <= pages; page += 1) {
    const next = await memberApi.list({ page, pageSize: MEMBER_PAGE_SIZE, status: 'Active' });
    all.push(...next.data);
  }
  return all;
};

/*
 * This function is used to define the SelfChitFormPage type.
*/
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
      const [branchResult, activeMembers] = await Promise.all([
        branchApi.list({ page: 1, pageSize: 100 }).catch(() => ({ data: [] as BranchRecord[] })),
        loadAllActiveMembers(),
      ]);
      setBranches(branchResult.data);
      setMembers(activeMembers);
    } catch {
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
    if (!availablePickerMembers.length) {
      notifyWarning(
        'No subscribers available',
        'All active subscribers are already added or selected as the self chit person.'
      );
      return;
    }
    if (!pickerMemberId) {
      notifyWarning('Select subscriber', 'Choose a subscriber from the list, then click Add Self Chit.');
      return;
    }
    const member = members.find((item) => String(item.memberId) === pickerMemberId);
    if (!member) {
      notifyWarning('Select subscriber', 'The selected subscriber is no longer available.');
      setPickerMemberId('');
      return;
    }
    setPersons((current) => [...current, toPerson(member)]);
    setPickerMemberId('');
    notifySuccess(`${member.memberName} added to self chit.`);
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
    <div className="sc-page">
      <section className="sc-card">
        <header className="sc-head">
          <span className="lv-head-icon" aria-hidden="true">
            <UsersRound size={18} />
          </span>
          <div className="sc-head-text">
            <h1 className="sc-title">{title}</h1>
            <p className="sc-subtitle">
              Select the self chit person, add subscribers with Add Self Chit, then Save.
            </p>
          </div>
          <Link to={LIST_PATH} className="sc-btn sc-btn--ghost">
            <List size={15} />
            <span>Go To List</span>
          </Link>
        </header>

        {error ? <div className="alert alert-danger py-2 mx-3 mt-3 mb-0">{error}</div> : null}

        <div className="sc-section">
          <div className="sc-section-title">
            <UserRound size={14} />
            Self Chit Person &amp; Member Information
          </div>
          <div className="row g-2 g-md-3">
            <div className="col-12 col-md-7 col-xl-5">
              <IconField icon={UserRound} label="Subscriber" required>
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
              </IconField>
            </div>
            <div className="col-12 col-md-5 col-xl-3">
              <IconField icon={Building2} label="Branch" required>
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
              </IconField>
            </div>
            <div className="col-12 col-xl-4">
              <label className="form-label branch-form-label">Member Information</label>
              <div className={`sc-info${primaryInfo ? ' has-data' : ''}`}>
                <MapPin size={15} aria-hidden="true" />
                {primaryInfo ? (
                  <div className="sc-info-text">
                    <strong>{primaryInfo.name}</strong>
                    <span>{primaryInfo.address || 'Address not available'}</span>
                  </div>
                ) : (
                  <span className="sc-info-empty">Select a subscriber to view details.</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {!readOnly ? (
          <div className="sc-section">
            <div className="sc-section-title">
              <UserPlus size={14} />
              Person Selection
            </div>
            <div className="sc-picker">
              <div className="sc-picker-field">
                <IconField icon={Search} label="Subscriber">
                  <select
                    className="form-select"
                    value={pickerMemberId}
                    onChange={(event) => setPickerMemberId(event.target.value)}
                  >
                    <option value="">
                      {availablePickerMembers.length
                        ? 'Select subscriber'
                        : 'No more active subscribers available'}
                    </option>
                    {availablePickerMembers.map((member) => (
                      <option key={member.memberId} value={String(member.memberId)}>
                        {member.memberCode} — {member.memberName}
                      </option>
                    ))}
                  </select>
                </IconField>
              </div>
              <div className="sc-picker-actions">
                <button type="button" className="sc-btn sc-btn--primary" onClick={addPerson}>
                  <Plus size={15} />
                  Add Self Chit
                </button>
                <button type="button" className="sc-btn sc-btn--ghost" onClick={clearPicker}>
                  <Eraser size={15} />
                  Clear
                </button>
              </div>
            </div>
          </div>
        ) : null}

        <div className="sc-section">
          <div className="sc-section-title">
            <Users size={14} />
            Person Information
            <span className="sc-count">{persons.length}</span>
          </div>
          <div className="sc-table-wrap">
            <table className="sc-table">
              <thead>
                <tr>
                  <th className="is-center">S.No</th>
                  <th>Name</th>
                  <th>S/D D/O</th>
                  <th>Place</th>
                  <th>Phone</th>
                  {!readOnly ? <th className="is-center">Delete</th> : null}
                </tr>
              </thead>
              <tbody>
                {persons.length === 0 ? (
                  <tr>
                    <td colSpan={readOnly ? 5 : 6} className="sc-table-empty">
                      No subscribers added yet.
                    </td>
                  </tr>
                ) : (
                  persons.map((person, index) => (
                    <tr key={person.memberId}>
                      <td className="is-center" data-label="S.No">{index + 1}</td>
                      <td data-label="Name">{person.memberName ?? '—'}</td>
                      <td data-label="S/D D/O">{person.fatherHusbandName ?? '—'}</td>
                      <td data-label="Place">{person.place ?? '—'}</td>
                      <td data-label="Phone">{person.mobileNumber ?? '—'}</td>
                      {!readOnly ? (
                        <td className="is-center" data-label="Delete">
                          <button
                            type="button"
                            className="cg-action-btn is-delete"
                            title="Delete"
                            onClick={() => removePerson(person.memberId)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      ) : null}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <footer className="sc-actions">
          <button
            type="button"
            className="sc-btn sc-btn--ghost"
            onClick={() => navigate(LIST_PATH)}
          >
            <X size={15} />
            Cancel
          </button>
          {!readOnly ? (
            <button
              type="button"
              className="sc-btn sc-btn--success"
              disabled={saving}
              onClick={() => void handleSave()}
            >
              <Save size={15} />
              {saving ? 'Saving…' : 'Save'}
            </button>
          ) : null}
        </footer>
      </section>
    </div>
  );
}
