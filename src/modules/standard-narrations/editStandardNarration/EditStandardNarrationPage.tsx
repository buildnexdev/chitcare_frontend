import { useParams } from 'react-router-dom';
import StandardNarrationFormPage from '../StandardNarrationFormPage';

export default function EditStandardNarrationPage() {
  const { id } = useParams();
  return <StandardNarrationFormPage mode="edit" narrationId={Number(id)} />;
}