/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the edit chit group page for the chit groups edit chit group.
 */
import { useParams } from 'react-router-dom';
import ChitGroupFormPage from '../ChitGroupFormPage';

/*
 * This function is used to define the EditChitGroupPage type.
*/
export default function EditChitGroupPage() {
  const { id } = useParams();
  return <ChitGroupFormPage mode="edit" groupId={Number(id)} />;
}
