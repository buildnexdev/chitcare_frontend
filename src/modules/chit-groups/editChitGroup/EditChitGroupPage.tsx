import { useParams } from 'react-router-dom';
import ChitGroupFormPage from '../ChitGroupFormPage';

export default function EditChitGroupPage() {
  const { id } = useParams();
  return <ChitGroupFormPage mode="edit" groupId={Number(id)} />;
}
