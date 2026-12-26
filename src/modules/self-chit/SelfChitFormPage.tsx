/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the self chit form page.
 */
import {
  Eraser,
  Info,
  List,
  Loader2,
  Plus,
  Save,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LoadingSpinner, notifyError, notifySuccess, notifyWarning } from '../../components/ui';
import EntryUniqueCode, { useEntryUniqueCode } from '../../components/layout/EntryUniqueCode';
import { useEntryPermission } from '../../permissions/useEntryPermission';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { memberApi, type MemberDetail, type MemberListRecord } from '../../services/memberService';
import { selfChitApi, type SelfChitPerson } from '../../services/selfChitService';
import { getApiMessage } from '../../services/apiEnvelope';
import '../../styles/chit-group-entry.css';
import '../../styles/self-chit-entry.css';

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

function EntryRow({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <label className="cg-entry-row">
      <span className="cg-entry-label">
        {label}
        {required ? <em>*</em> : null}
      </span>
      <span className="cg-entry-colon">:</span>
      <span className="cg-entry-control">{children}</span>
    </label>
  );
}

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
  const { canSave } = useEntryPermission(mode === 'edit');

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
  const [selfChitCode, setSelfChitCode] = useState('');
  const uniqueCode = useEntryUniqueCode(mode === 'create' ? 'selfChit' : undefined, selfChitCode);

  const title =
    mode === 'view' ? 'VIEW SELF CHIT' : mode === 'edit' ? 'EDIT SELF CHIT' : 'SELF CHIT ENTRY';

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
        setSelfChitCode(record.selfChitCode ?? '');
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
      const message = 'Select a branch (taken from the self chit person when available).';
      setError(message);
      notifyError('Save failed', message);
      return;
    }
    if (!primaryMemberId) {
      const message = 'Select the self chit person.';
      setError(message);
      notifyError('Save failed', message);
      return;
    }
    if (!persons.length) {
      const message = 'Add at least one subscriber using Add Self Chit.';
      setError(message);
      notifyError('Save failed', message);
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
      notifySuccess('Self chit saved', 'Self chit saved successfully.');
      navigate(LIST_PATH, { replace: true });
    } catch (err: unknown) {
      const message = getApiMessage(err, 'Unable to save self chit.');
      setError(message);
      notifyError('Save failed', message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="cg-entry-page self-chit-entry-page">
        <LoadingSpinner label="Loading self chit…" size="sm" />
      </div>
    );
  }

  if (error && isEdit && !primaryMemberId && !persons.length) {
    return (
      <div className="cg-entry-page self-chit-entry-page">
        <div className="cg-entry-alert">{error}</div>
        <Link to={LIST_PATH}>Go To List</Link>
      </div>
    );
  }

  return (
    <div className="cg-entry-page self-chit-entry-page">
      <form
        className="cg-entry-form"
        onSubmit={(event) => {
          event.preventDefault();
          void handleSave();
        }}
      >
        <div className="entry-titlebar">
          <h2 className="cg-entry-title">
            <span className="cg-entry-title-line" aria-hidden="true" />
            <Users size={18} aria-hidden="true" />
            <span>{title}</span>
            <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
          </h2>
          <EntryUniqueCode label="Self Chit Code" value={selfChitCode || uniqueCode.code} />
        </div>

        {error ? <div className="cg-entry-alert">{error}</div> : null}

        <section>
          <div className="self-chit-entry-heads">
            <h3 className="cg-entry-section-head">
              <Info size={15} aria-hidden="true" />
              Self Chit Person
            </h3>
            <h3 className="cg-entry-section-head">
              <Info size={15} aria-hidden="true" />
              Member Information
            </h3>
          </div>
          <div className="cg-entry-grid">
            <div className="cg-entry-col">
              <EntryRow label="Subscriber" required>
                <select
                  value={primaryMemberId}
                  disabled={readOnly || mode === 'edit'}
                  onChange={(event) => {
                    setPrimaryMemberId(event.target.value);
                    setPersons((current) =>
                      current.filter((person) => String(person.memberId) !== event.target.value)
                    );
                  }}
                >
                  <option value="">Select</option>
                  {members.map((member) => (
                    <option key={member.memberId} value={String(member.memberId)}>
                      {member.memberCode} — {member.memberName}
                    </option>
                  ))}
                </select>
              </EntryRow>
              <EntryRow label="Branch" required>
                <select
                  value={branchId}
                  disabled={readOnly}
                  onChange={(event) => setBranchId(event.target.value)}
                >
                  <option value="">Select</option>
                  {branches.map((branch) => (
                    <option key={branch.branchID} value={String(branch.branchID)}>
                      {branch.branchName}
                    </option>
                  ))}
                </select>
              </EntryRow>
            </div>
            <div className="cg-entry-col">
              <div className="cg-entry-row">
                <span className="cg-entry-label">Name</span>
                <span className="cg-entry-colon">:</span>
                <span className="cg-entry-control">
                  <span className={`self-chit-info${primaryInfo ? '' : ' is-empty'}`}>
                    {primaryInfo?.name ?? 'Select a subscriber'}
                  </span>
                </span>
              </div>
              <div className="cg-entry-row">
                <span className="cg-entry-label">Address</span>
                <span className="cg-entry-colon">:</span>
                <span className="cg-entry-control">
                  <span className={`self-chit-info${primaryInfo?.address ? '' : ' is-empty'}`}>
                    {primaryInfo
                      ? primaryInfo.address || 'Address not available'
                      : 'Select a subscriber'}
                  </span>
                </span>
              </div>
            </div>
          </div>
        </section>

        {!readOnly ? (
          <section>
            <h3 className="cg-entry-section-head">
              <UserPlus size={15} aria-hidden="true" />
              Person Selection
            </h3>
            <div className="self-chit-picker">
              <EntryRow label="Subscriber">
                <select
                  value={pickerMemberId}
                  onChange={(event) => setPickerMemberId(event.target.value)}
                >
                  <option value="">
                    {availablePickerMembers.length
                      ? 'Select'
                      : 'No more active subscribers available'}
                  </option>
                  {availablePickerMembers.map((member) => (
                    <option key={member.memberId} value={String(member.memberId)}>
                      {member.memberCode} — {member.memberName}
                    </option>
                  ))}
                </select>
              </EntryRow>
              <div className="self-chit-picker-actions">
                <button type="button" className="self-chit-add" onClick={addPerson}>
                  <Plus size={14} />
                  Add Self Chit
                </button>
                <button type="button" onClick={clearPicker}>
                  <Eraser size={14} />
                  Clear
                </button>
              </div>
            </div>
          </section>
        ) : null}

        <section>
          <h3 className="cg-entry-section-head">
            <Users size={15} aria-hidden="true" />
            Person Information
          </h3>
          <div className="self-chit-table-wrap">
            <table className="self-chit-table">
              <thead>
                <tr>
                  <th className="is-center">S.No</th>
                  {!readOnly ? <th className="is-center">Operations</th> : null}
                  <th>Name</th>
                  <th>S/O D/O</th>
                  <th>Place</th>
                  <th>Phone</th>
                </tr>
              </thead>
              <tbody>
                {persons.length === 0 ? (
                  <tr>
                    <td colSpan={readOnly ? 5 : 6} className="self-chit-table-empty">
                      No subscribers added yet.
                    </td>
                  </tr>
                ) : (
                  persons.map((person, index) => (
                    <tr key={person.memberId}>
                      <td className="is-center">{index + 1}</td>
                      {!readOnly ? (
                        <td className="is-center">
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
        </section>

        <div className="cg-entry-actions">
          <div className="cg-entry-buttons">
            {readOnly || !canSave ? null : (
              <button type="submit" className="cg-entry-save" disabled={saving}>
                {saving ? <Loader2 size={14} className="cg-entry-spin" /> : <Save size={14} />}
                {saving ? 'Saving' : 'Save'}
              </button>
            )}
            <button type="button" className="cg-entry-cancel" onClick={() => navigate(LIST_PATH)}>
              <X size={14} />
              {readOnly ? 'Close' : 'Cancel'}
            </button>
            <button type="button" className="cg-entry-list" onClick={() => navigate(LIST_PATH)}>
              <List size={14} />
              Go To List
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
