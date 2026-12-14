/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the edit staff page.
 */
import { useParams } from 'react-router-dom';
import StaffFormPage from '../StaffFormPage';

/*
 * This function is used to define the EditStaffPage type.
*/
export default function EditStaffPage() {
  const { id } = useParams();
  const userId = Number(id);
  return <StaffFormPage mode="edit" userId={Number.isFinite(userId) ? userId : undefined} />;
}