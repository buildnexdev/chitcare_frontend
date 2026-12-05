import { Navigate } from 'react-router-dom';

export default function AddTRBookPage() {
  return <Navigate to="/masters/tr-book-management" replace state={{ openCreate: true }} />;
}
