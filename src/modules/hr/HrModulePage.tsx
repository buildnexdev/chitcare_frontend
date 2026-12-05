import { Navigate, useLocation } from 'react-router-dom';
import { hrDefinitions, routeToResource } from '../../constants/hrDefinitions';
import EmployeeListPage from './employee/EmployeeListPage';
import HrCrudPage from './HrCrudPage';
import HrDashboardPage from './HrDashboardPage';
import HrReportsPage from './HrReportsPage';

export default function HrModulePage() {
  const location = useLocation();
  const key = routeToResource[location.pathname];

  if (!key) {
    return <Navigate to="/hr/dashboard" replace />;
  }

  if (key === 'dashboard') {
    return <HrDashboardPage />;
  }

  if (key === 'reports') {
    return <HrReportsPage />;
  }

  if (key === 'employees') {
    return <EmployeeListPage />;
  }

  const definition = hrDefinitions[key];
  if (!definition) {
    return <Navigate to="/hr/dashboard" replace />;
  }

  return <HrCrudPage definition={definition} />;
}
