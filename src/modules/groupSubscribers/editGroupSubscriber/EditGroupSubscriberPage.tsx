/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the edit group subscriber page for the group subscribers edit group subscriber.
 */
import { useParams } from 'react-router-dom';
import GroupSubscriberFormPage from '../GroupSubscriberFormPage';

/*
 * This function is used to define the EditGroupSubscriberPage type.
*/
export default function EditGroupSubscriberPage() {
  const { id } = useParams();
  return <GroupSubscriberFormPage mode="edit" groupMemberId={Number(id)} />;
}
