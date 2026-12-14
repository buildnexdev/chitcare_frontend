/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the view chit group page for the chit groups view chit group.
 */
import { useParams } from 'react-router-dom';
import ChitGroupFormPage from '../ChitGroupFormPage';

/*
 * This function is used to define the ViewChitGroupPage type.
*/
export default function ViewChitGroupPage() {
  const { id } = useParams();
  return <ChitGroupFormPage mode="view" groupId={Number(id)} />;
}
