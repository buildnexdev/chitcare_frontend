import { Navigate } from 'react-router-dom';

export default function AddBankPage() {
  return <Navigate to="/masters/banks" replace state={{ openCreate: true }} />;
}
