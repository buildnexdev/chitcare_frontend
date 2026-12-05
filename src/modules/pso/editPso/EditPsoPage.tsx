import { useParams } from 'react-router-dom';
import PsoFormPage from '../PsoFormPage';

export default function EditPsoPage() {
  const { id } = useParams();
  return <PsoFormPage mode="edit" psoId={Number(id)} />;
}
