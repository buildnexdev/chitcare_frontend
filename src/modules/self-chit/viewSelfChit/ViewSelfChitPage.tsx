import { useParams } from 'react-router-dom';
import SelfChitFormPage from '../SelfChitFormPage';

export default function ViewSelfChitPage() {
  const { id } = useParams();
  return <SelfChitFormPage mode="view" selfChitId={Number(id)} />;
}
