/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the view staff page.
 */
import { useParams } from 'react-router-dom';
import StaffFormPage from '../StaffFormPage';

/*
 * This function is used to define the ViewStaffPage type.
*/
export default function ViewStaffPage() {
  const { id } = useParams();
  const userId = Number(id);
  return <StaffFormPage mode="view" userId={Number.isFinite(userId) ? userId : undefined} />;
}