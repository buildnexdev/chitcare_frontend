import { useParams } from 'react-router-dom';
import TRBookEntryFormPage from '../TRBookEntryFormPage';

export default function EditTRBookEntryPage() {
  const { id } = useParams();
  return <TRBookEntryFormPage mode="edit" entryId={Number(id)} />;
}
