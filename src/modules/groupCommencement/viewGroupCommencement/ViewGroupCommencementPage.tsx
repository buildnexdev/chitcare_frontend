import { useParams } from 'react-router-dom';
import GroupCommencementFormPage from '../GroupCommencementFormPage';

export default function ViewGroupCommencementPage() {
  const { id } = useParams();
  return <GroupCommencementFormPage mode="view" commencementId={Number(id)} />;
}
