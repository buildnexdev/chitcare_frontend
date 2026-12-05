import { Navigate } from 'react-router-dom';

export default function AddAccountGroupPage() {
  return <Navigate to="/masters/account-groups" replace state={{ openCreate: true }} />;
}
