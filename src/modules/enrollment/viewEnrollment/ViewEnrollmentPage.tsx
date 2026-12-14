/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the view enrollment page.
 */
import { useParams } from 'react-router-dom';
import EnrollmentFormPage from '../EnrollmentFormPage';

/*
 * This function is used to define the ViewEnrollmentPage type.
*/
export default function ViewEnrollmentPage() {
  const { id } = useParams();
  return <EnrollmentFormPage mode="view" enrollmentId={Number(id)} />;
}