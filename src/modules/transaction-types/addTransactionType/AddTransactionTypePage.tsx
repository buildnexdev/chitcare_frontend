import { Navigate } from 'react-router-dom';

export default function AddTransactionTypePage() {
  return <Navigate to="/masters/transaction-types" replace state={{ openCreate: true }} />;
}
