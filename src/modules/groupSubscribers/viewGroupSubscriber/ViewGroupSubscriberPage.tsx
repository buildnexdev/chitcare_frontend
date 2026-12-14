/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the view group subscriber page for the group subscribers view group subscriber.
 */
import { useParams } from 'react-router-dom';
import GroupSubscriberFormPage from '../GroupSubscriberFormPage';

/*
 * This function is used to define the ViewGroupSubscriberPage type.
*/
export default function ViewGroupSubscriberPage() {
  const { id } = useParams();
  return <GroupSubscriberFormPage mode="view" groupMemberId={Number(id)} />;
}
