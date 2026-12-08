import { useParams } from 'react-router-dom';
import MemberFormPage from '../MemberFormPage';

export default function ViewMemberPage() {
  const { id } = useParams();
  const memberId = Number(id);
  return <MemberFormPage mode="view" memberId={Number.isFinite(memberId) ? memberId : undefined} />;
}