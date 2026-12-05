import { useParams } from 'react-router-dom';
import FdrFormPage from '../FdrFormPage';

export default function ViewFdrPage() {
  const { id } = useParams();
  return <FdrFormPage mode="view" fdrId={Number(id)} />;
}
