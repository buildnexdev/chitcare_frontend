import { useParams } from 'react-router-dom';
import GuarantorFormPage from '../GuarantorFormPage';

export default function EditGuarantorPage() {
  const { id } = useParams();
  return <GuarantorFormPage mode="edit" guarantorId={Number(id)} />;
}
