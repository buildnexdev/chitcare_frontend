import { useParams } from 'react-router-dom';
import AccountGroupFormPage from '../AccountGroupFormPage';

export default function ViewAccountGroupPage() {
  const { id } = useParams();
  return <AccountGroupFormPage mode="view" groupId={Number(id)} />;
}
