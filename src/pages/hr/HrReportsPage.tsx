/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the hr reports page for the pages hr.
 */
import { useEffect, useState } from 'react';
import { hrApi, hrResources } from '../../lib/hrApi';

/*
 * This function is used to define the HrReportsPage type.
*/
export default function HrReportsPage() {
  const [counts, setCounts] = useState<Record<string, Record<string, number>>>({});
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    hrApi
      .dashboard()
      .then((data) => setCounts(data.counts))
      .catch((err: unknown) => {
        const message =
          ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data?.message ?? (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
          'Unable to load HR reports.';
        setError(message);
      });
  }, []);

  return (
    <div>
      <h2 className="h4 mb-1">HR Reports</h2>
      <p className="text-muted mb-4">
        Attendance, leave, payroll and employee reports
      </p>

      {error && <div className="alert alert-danger py-2">{error}</div>}

      <div className="table-responsive border rounded-3">
        <table className="table table-hover mb-0 align-middle">
          <thead className="table-light">
            <tr>
              <th className="is-center">S.No</th>
              <th>Module</th>
              <th>Total records</th>
              <th>Active / Approved</th>
              <th>Pending</th>
            </tr>
          </thead>
          <tbody>
            {hrResources.map((resource, index) => {
              const item = counts[resource] ?? {};
              return (
                <tr key={resource}>
                      <td className="is-center">{index + 1}</td>
                  <td className="text-capitalize">{resource.replace('-', ' ')}</td>
                  <td>{item.All ?? 0}</td>
                  <td>{item.Active ?? item.Approved ?? item.Paid ?? 0}</td>
                  <td>{item.Pending ?? item.Draft ?? 0}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
