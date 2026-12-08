import { useParams } from 'react-router-dom';
import StaffFormPage from '../StaffFormPage';

export default function EditStaffPage() {
  const { id } = useParams();
  const userId = Number(id);
  return <StaffFormPage mode="edit" userId={Number.isFinite(userId) ? userId : undefined} />;
}