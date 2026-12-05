import { Navigate } from 'react-router-dom';

export default function AddCostCenterPage() {
  return <Navigate to="/masters/cost-centers" replace state={{ openCreate: true }} />;
}
