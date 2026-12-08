import { useParams } from 'react-router-dom';
import AccountFormPage from '../AccountFormPage';

export default function ViewAccountPage() {
  const { id } = useParams();
  return <AccountFormPage mode="view" accountId={Number(id)} />;
}
