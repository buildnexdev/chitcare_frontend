/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the add department page.
 */
import { Navigate } from 'react-router-dom';

/*
 * This function is used to define the AddDepartmentPage type.
*/
export default function AddDepartmentPage() {
  return (
    <Navigate to="/organization/department-management" replace state={{ openCreate: true }} />
  );
}
