/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the edit account page for the accounts edit account.
 */
import { useParams } from 'react-router-dom';
import AccountFormPage from '../AccountFormPage';

/*
 * This function is used to define the EditAccountPage type.
*/
export default function EditAccountPage() {
  const { id } = useParams();
  return <AccountFormPage mode="edit" accountId={Number(id)} />;
}
