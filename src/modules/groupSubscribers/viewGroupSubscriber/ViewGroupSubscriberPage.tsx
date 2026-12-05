import { useParams } from 'react-router-dom';
import GroupSubscriberFormPage from '../GroupSubscriberFormPage';

export default function ViewGroupSubscriberPage() {
  const { id } = useParams();
  return <GroupSubscriberFormPage mode="view" groupMemberId={Number(id)} />;
}
