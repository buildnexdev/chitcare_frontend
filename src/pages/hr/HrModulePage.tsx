/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the hr module page for the pages hr.
 */
import { Navigate, useLocation } from 'react-router-dom';
import { hrDefinitions, routeToResource } from '../../config/hrDefinitions';
import EmployeeListPage from './EmployeeListPage';
import HrCrudPage from './HrCrudPage';
import HrDashboardPage from './HrDashboardPage';
import HrReportsPage from './HrReportsPage';

/*
 * This function is used to define the HrModulePage type.
*/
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
