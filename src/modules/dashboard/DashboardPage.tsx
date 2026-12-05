import { useAppSelector } from '../../stores/hooks';

export default function DashboardPage() {
  const user = useAppSelector((state) => state.auth.user);

  return (
    <div>
      <h2 className="h4 mb-2">Welcome back</h2>
      <p className="text-muted mb-4">
        You are signed in to <strong>buildnexdev chitcare</strong>.
      </p>

      <div className="row g-3">
        <div className="col-md-6 col-xl-3">
          <div className="border rounded-3 p-3 bg-light">
            <div className="text-muted small">User</div>
            <div className="fw-semibold">{user?.fullName || user?.userName}</div>
          </div>
        </div>
        <div className="col-md-6 col-xl-3">
          <div className="border rounded-3 p-3 bg-light">
            <div className="text-muted small">Role</div>
            <div className="fw-semibold">{user?.role}</div>
          </div>
        </div>
        <div className="col-md-6 col-xl-3">
          <div className="border rounded-3 p-3 bg-light">
            <div className="text-muted small">Email</div>
            <div className="fw-semibold">{user?.email || '-'}</div>
          </div>
        </div>
        <div className="col-md-6 col-xl-3">
          <div className="border rounded-3 p-3 bg-light">
            <div className="text-muted small">User ID</div>
            <div className="fw-semibold">{user?.userId}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
