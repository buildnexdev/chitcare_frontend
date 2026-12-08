import { useParams } from 'react-router-dom';
import MemberFormPage from '../MemberFormPage';

export default function EditMemberPage() {
  const { id } = useParams();
  const memberId = Number(id);
  return <MemberFormPage mode="edit" memberId={Number.isFinite(memberId) ? memberId : undefined} />;
}