import { useParams } from 'react-router-dom';
import AccountGroupFormPage from '../AccountGroupFormPage';

export default function EditAccountGroupPage() {
  const { id } = useParams();
  return <AccountGroupFormPage mode="edit" groupId={Number(id)} />;
}
