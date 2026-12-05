import { useParams } from 'react-router-dom';
import FdrFormPage from '../FdrFormPage';

export default function EditFdrPage() {
  const { id } = useParams();
  return <FdrFormPage mode="edit" fdrId={Number(id)} />;
}
