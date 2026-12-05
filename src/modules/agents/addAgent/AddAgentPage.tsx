import { Navigate } from 'react-router-dom';

export default function AddAgentPage() {
  return <Navigate to="/masters/agent-management" replace state={{ openCreate: true }} />;
}
