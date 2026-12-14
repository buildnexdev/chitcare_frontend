/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the edit group commencement page.
 */
import { useParams } from 'react-router-dom';
import GroupCommencementFormPage from '../GroupCommencementFormPage';

/*
 * This function is used to define the EditGroupCommencementPage type.
*/
export default function EditGroupCommencementPage() {
  const { id } = useParams();
  return <GroupCommencementFormPage mode="edit" commencementId={Number(id)} />;
}
