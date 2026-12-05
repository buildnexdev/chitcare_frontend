import { Navigate } from 'react-router-dom';

export default function AddAccountBudgetPage() {
  return <Navigate to="/masters/account-budgets" replace state={{ openCreate: true }} />;
}
