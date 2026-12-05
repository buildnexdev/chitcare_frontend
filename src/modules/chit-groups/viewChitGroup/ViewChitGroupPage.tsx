import { useParams } from 'react-router-dom';
import ChitGroupFormPage from '../ChitGroupFormPage';

export default function ViewChitGroupPage() {
  const { id } = useParams();
  return <ChitGroupFormPage mode="view" groupId={Number(id)} />;
}
