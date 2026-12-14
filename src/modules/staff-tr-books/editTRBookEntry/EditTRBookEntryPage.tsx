/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the edit trbook entry page for the staff tr books edit trbook entry.
 */
import { useParams } from 'react-router-dom';
import TRBookEntryFormPage from '../TRBookEntryFormPage';

/*
 * This function is used to define the EditTRBookEntryPage type.
*/
export default function EditTRBookEntryPage() {
  const { id } = useParams();
  return <TRBookEntryFormPage mode="edit" entryId={Number(id)} />;
}
