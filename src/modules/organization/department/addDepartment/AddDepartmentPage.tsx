import { Navigate } from 'react-router-dom';

export default function AddDepartmentPage() {
  return (
    <Navigate to="/organization/department-management" replace state={{ openCreate: true }} />
  );
}
