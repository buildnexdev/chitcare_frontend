/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the edit self chit page.
 */
import { useParams } from 'react-router-dom';
import SelfChitFormPage from '../SelfChitFormPage';

/*
 * This function is used to define the EditSelfChitPage type.
*/
export default function EditSelfChitPage() {
  const { id } = useParams();
  return <SelfChitFormPage mode="edit" selfChitId={Number(id)} />;
}
