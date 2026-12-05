import { useParams } from 'react-router-dom';
import PsoFormPage from '../PsoFormPage';

export default function ViewPsoPage() {
  const { id } = useParams();
  return <PsoFormPage mode="view" psoId={Number(id)} />;
}
