import { useParams } from 'react-router-dom';
import GroupSubscriberFormPage from '../GroupSubscriberFormPage';

export default function EditGroupSubscriberPage() {
  const { id } = useParams();
  return <GroupSubscriberFormPage mode="edit" groupMemberId={Number(id)} />;
}
