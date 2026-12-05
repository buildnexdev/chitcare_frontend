import { Navigate } from 'react-router-dom';

export default function AddRoutePage() {
  return <Navigate to="/organization/route-management" replace state={{ openCreate: true }} />;
}
