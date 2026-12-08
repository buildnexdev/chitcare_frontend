import { useParams } from 'react-router-dom';
import GuarantorFormPage from '../GuarantorFormPage';

export default function ViewGuarantorPage() {
  const { id } = useParams();
  return <GuarantorFormPage mode="view" guarantorId={Number(id)} />;
}
