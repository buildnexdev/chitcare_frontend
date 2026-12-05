import { Navigate } from 'react-router-dom';

export default function AddCostCategoryPage() {
  return <Navigate to="/masters/cost-categories" replace state={{ openCreate: true }} />;
}
