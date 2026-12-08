import { useParams } from 'react-router-dom';
import SelfChitFormPage from '../SelfChitFormPage';

export default function EditSelfChitPage() {
  const { id } = useParams();
  return <SelfChitFormPage mode="edit" selfChitId={Number(id)} />;
}
