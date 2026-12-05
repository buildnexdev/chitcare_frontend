import { useParams } from 'react-router-dom';
import GroupCommencementFormPage from '../GroupCommencementFormPage';

export default function EditGroupCommencementPage() {
  const { id } = useParams();
  return <GroupCommencementFormPage mode="edit" commencementId={Number(id)} />;
}
