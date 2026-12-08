import { useParams } from 'react-router-dom';
import AccountFormPage from '../AccountFormPage';

export default function EditAccountPage() {
  const { id } = useParams();
  return <AccountFormPage mode="edit" accountId={Number(id)} />;
}
