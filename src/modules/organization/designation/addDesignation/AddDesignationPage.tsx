import { Navigate } from 'react-router-dom';

export default function AddDesignationPage() {
  return (
    <Navigate to="/organization/designation-management" replace state={{ openCreate: true }} />
  );
}
