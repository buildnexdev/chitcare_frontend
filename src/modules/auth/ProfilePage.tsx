/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file is used to create the profile page for the auth modules.
 */
import { Eye, EyeOff, KeyRound, Save, UserRound } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { LoadingSpinner, PageHeader, showNotification } from '../../components/ui';
import { getApiMessage, unwrapApiData } from '../../services/apiEnvelope';
import api from '../../services/apiClient';
import { resolveUploadUrl } from '../../services/groupSubscriberService';
import { ReportCard, ReportDetails } from '../reports/enrollments/reportShared';
import '../../styles/employee-list.css';
import '../../styles/security.css';
import '../../styles/hr-modules.css';

/* Create the profile */
type Profile = {
  userId: number;
  userName: string;
  fullName: string | null;
  email: string | null;
  phoneNumber: string | null;
  role: string;
  isActive: boolean;
  employeeCode: string | null;
  employeePhoto: string | null;
  branchName: string | null;
  memberSince: string | null;
  lastLogin: string | null;
};

/* Create the format day */
const formatDay = (value: string | null) =>
  value ? new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

/* Create the profile page */
  export default function ProfilePage() {
  /* Create the profile */
  const [profile, setProfile] = useState<Profile | null>(null);
  /* Create the loading */
  const [loading, setLoading] = useState(true);
  /* Create the load error */
  const [loadError, setLoadError] = useState<string | null>(null);

  /* Create the current */
  const [current, setCurrent] = useState('');
  /* Create the next */
  const [next, setNext] = useState('');
  /* Create the confirm */
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  /* Create the error */
  const [error, setError] = useState<string | null>(null);

  /* Create the use effect */
  useEffect(() => {
    api
      .get('/auth/profile')
      .then((response) => setProfile(unwrapApiData<Profile>(response.data)))
      .catch((err: unknown) => setLoadError(getApiMessage(err, 'Unable to load your profile.')))
      .finally(() => setLoading(false));
  }, []);

  /* Create the submit */
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!current) return setError('Enter your current password.');
    if (next.length < 8) return setError('New password must be at least 8 characters.');
    if (next === current) return setError('New password must be different from the current password.');
    if (next !== confirm) return setError('New password and confirm password do not match.');
    setSaving(true);
    try {
      await api.post('/auth/change-password', { currentPassword: current, newPassword: next });
      showNotification('Password', 'Your password was changed.', 'success');
      setCurrent('');
      setNext('');
      setConfirm('');
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to change the password.'));
    } finally {
      setSaving(false);
    }
  };

  /* Create the photo */
  const photo = resolveUploadUrl(profile?.employeePhoto) || '';
  /* Create the input type */
  const inputType = show ? 'text' : 'password';

  /* Create the return */
  return (
    <div className="emp-list-page hr-page">
      <PageHeader title="My Profile" description="Your sign-in details and password." icon={UserRound} />
      {loading ? <LoadingSpinner label="Loading profile…" /> : null}
      {loadError ? <div className="alert alert-danger py-2">{loadError}</div> : null}

      {profile ? (
        <div className="row g-3">
          <div className="col-lg-6 col-12">
            <ReportCard title="Account Details" icon={UserRound}>
              <div className="d-flex align-items-center gap-3 mb-3">
                {photo ? (
                  <img src={photo} alt="" className="profile-avatar-img" style={{ width: 56, height: 56 }} />
                ) : (
                  <span className="profile-avatar" style={{ width: 56, height: 56, fontSize: '1.3rem' }}>
                    {(profile.fullName || profile.userName).charAt(0).toUpperCase()}
                  </span>
                )}
                <div>
                  <div className="fw-bold fs-6">{profile.fullName || profile.userName}</div>
                  <span className="att-badge att-badge--present">{profile.role}</span>
                </div>
              </div>
              <ReportDetails
                items={[
                  ['Username', profile.userName],
                  ['Employee code', profile.employeeCode || '—'],
                  ['Email', profile.email || '—'],
                  ['Phone', profile.phoneNumber || '—'],
                  ['Branch', profile.branchName || '—'],
                  ['Status', profile.isActive ? 'Active' : 'Inactive'],
                  ['Member since', formatDay(profile.memberSince)],
                  ['Last sign-in', profile.lastLogin || '—'],
                ]}
              />
            </ReportCard>
          </div>

          <div className="col-lg-6 col-12">
            <ReportCard title="Change Password" subtitle="Use at least 8 characters." icon={KeyRound}>
              <form onSubmit={submit} noValidate autoComplete="off">
                {error ? <div className="alert alert-danger py-2">{error}</div> : null}
                <div className="row g-3">
                  <div className="col-12">
                    <label className="form-label" htmlFor="pw-current">Current password</label>
                    <input id="pw-current" type={inputType} className="form-control" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
                  </div>
                  <div className="col-12">
                    <label className="form-label" htmlFor="pw-new">New password</label>
                    <input id="pw-new" type={inputType} className="form-control" autoComplete="new-password" maxLength={100} value={next} onChange={(e) => setNext(e.target.value)} />
                  </div>
                  <div className="col-12">
                    <label className="form-label" htmlFor="pw-confirm">Confirm new password</label>
                    <input id="pw-confirm" type={inputType} className="form-control" autoComplete="new-password" maxLength={100} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
                  </div>
                </div>
                <div className="sec-form-actions">
                  <button type="button" className="btn btn-light rpt-btn" onClick={() => setShow((value) => !value)}>
                    {show ? <EyeOff size={15} /> : <Eye size={15} />}
                    {show ? 'Hide' : 'Show'}
                  </button>
                  <button type="submit" className="btn btn-primary rpt-btn rpt-btn--primary" disabled={saving}>
                    {saving ? <span className="spinner-border spinner-border-sm" aria-hidden="true" /> : <Save size={15} />}
                    Change Password
                  </button>
                </div>
              </form>
            </ReportCard>
          </div>
        </div>
      ) : null}
    </div>
  );
}
