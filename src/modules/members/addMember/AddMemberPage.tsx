import { Navigate } from 'react-router-dom';

export default function AddMemberPage() {
  return <Navigate to="/masters/member-management" replace state={{ openCreate: true }} />;
}
