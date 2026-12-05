import { Navigate } from 'react-router-dom';

export default function AddGuarantorPage() {
  return <Navigate to="/masters/guarantor-management" replace state={{ openCreate: true }} />;
}
