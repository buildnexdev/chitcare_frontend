/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the edit enrollment page.
 */
import { useParams } from 'react-router-dom';
import EnrollmentFormPage from '../EnrollmentFormPage';

/*
 * This function is used to define the EditEnrollmentPage type.
*/
export default function EditEnrollmentPage() {
  const { id } = useParams();
  return <EnrollmentFormPage mode="edit" enrollmentId={Number(id)} />;
}