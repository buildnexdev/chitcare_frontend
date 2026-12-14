/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the edit account group page for the account groups edit account group.
 */
import { useParams } from 'react-router-dom';
import AccountGroupFormPage from '../AccountGroupFormPage';

/*
 * This function is used to define the EditAccountGroupPage type.
*/
export default function EditAccountGroupPage() {
  const { id } = useParams();
  return <AccountGroupFormPage mode="edit" groupId={Number(id)} />;
}
