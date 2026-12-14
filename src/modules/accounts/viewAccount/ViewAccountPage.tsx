/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the view account page for the accounts view account.
 */
import { useParams } from 'react-router-dom';
import AccountFormPage from '../AccountFormPage';

/*
 * This function is used to define the ViewAccountPage type.
*/
export default function ViewAccountPage() {
  const { id } = useParams();
  return <AccountFormPage mode="view" accountId={Number(id)} />;
}
