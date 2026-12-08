import { useParams } from 'react-router-dom';
import EnrollmentFormPage from '../EnrollmentFormPage';

export default function EditEnrollmentPage() {
  const { id } = useParams();
  return <EnrollmentFormPage mode="edit" enrollmentId={Number(id)} />;
}