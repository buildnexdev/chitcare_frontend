import { Navigate } from 'react-router-dom';

export default function AddAccountPage() {
  return <Navigate to="/masters/accounts" replace state={{ openCreate: true }} />;
}
