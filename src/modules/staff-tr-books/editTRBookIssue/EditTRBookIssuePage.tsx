import { useParams } from 'react-router-dom';
import TRBookIssueFormPage from '../TRBookIssueFormPage';

export default function EditTRBookIssuePage() {
  const { id } = useParams();
  return <TRBookIssueFormPage mode="edit" issueId={Number(id)} />;
}
