/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the hr dashboard page for the pages hr.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { hrApi } from '../../lib/hrApi';

/*
 * This function is used to define the DashboardData type.
*/
type DashboardData = {
  counts: Record<string, Record<string, number>>;
  metrics: Record<string, number>;
  generatedAt: string;
};

const cards = [
  { key: 'employees', label: 'Employees', to: '/hr/employees' },
  { key: 'departments', label: 'Departments', to: '/hr/departments' },
  { key: 'attendance', label: 'Attendance', to: '/hr/attendance' },
  { key: 'leaves', label: 'Leaves', to: '/hr/leave' },
  { key: 'payroll', label: 'Payroll', to: '/hr/payroll' },
];

/*
 * This function is used to define the HrDashboardPage type.
*/
export default function HrDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    hrApi
      .dashboard()
      .then(setData)
      .catch((err: unknown) => {
        const message =
          ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data?.message ?? (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
          'Unable to load HR dashboard.';
        setError(message);
      });
  }, []);

  return (
    <div>
      <h2 className="h4 mb-1">HR Dashboard</h2>
      <p className="text-muted mb-4">
        Employee statistics, attendance, leave and HR overview
      </p>

      {error && <div className="alert alert-danger py-2">{error}</div>}

      <div className="row g-3">
        {cards.map((card) => (
          <div className="col-md-6 col-xl-4" key={card.key}>
            <Link to={card.to} className="text-decoration-none">
              <div className="border rounded-3 p-3 bg-light h-100">
                <div className="text-muted small">{card.label}</div>
                <div className="display-6 fw-semibold text-dark">
                  {data?.metrics?.[card.key] ?? 0}
                </div>
              </div>
            </Link>
          </div>
        ))}
      </div>

      {data?.generatedAt && (
        <p className="text-muted small mt-4 mb-0">
          Last updated: {new Date(data.generatedAt).toLocaleString()}
        </p>
      )}
    </div>
  );
}
