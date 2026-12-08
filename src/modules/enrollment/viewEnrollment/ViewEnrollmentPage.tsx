import { useParams } from 'react-router-dom';
import EnrollmentFormPage from '../EnrollmentFormPage';

export default function ViewEnrollmentPage() {
  const { id } = useParams();
  return <EnrollmentFormPage mode="view" enrollmentId={Number(id)} />;
}