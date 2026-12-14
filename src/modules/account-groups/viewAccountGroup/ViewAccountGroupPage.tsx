/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the view account group page for the account groups view account group.
 */
import { useParams } from 'react-router-dom';
import AccountGroupFormPage from '../AccountGroupFormPage';

/*
 * This function is used to define the ViewAccountGroupPage type.
*/
export default function ViewAccountGroupPage() {
  const { id } = useParams();
  return <AccountGroupFormPage mode="view" groupId={Number(id)} />;
}
