import { Navigate } from 'react-router-dom';

export default function AddAreaPage() {
  return <Navigate to="/organization/area-management" replace state={{ openCreate: true }} />;
}
