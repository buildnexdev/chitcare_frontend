import { Navigate } from 'react-router-dom';

export default function AddStandardNarrationPage() {
  return <Navigate to="/masters/standard-narrations" replace state={{ openCreate: true }} />;
}
