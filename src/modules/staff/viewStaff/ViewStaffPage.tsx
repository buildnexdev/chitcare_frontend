import { useParams } from 'react-router-dom';
import StaffFormPage from '../StaffFormPage';

export default function ViewStaffPage() {
  const { id } = useParams();
  const userId = Number(id);
  return <StaffFormPage mode="view" userId={Number.isFinite(userId) ? userId : undefined} />;
}