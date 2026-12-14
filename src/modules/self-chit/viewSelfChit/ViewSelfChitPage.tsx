/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the view self chit page.
 */
import { useParams } from 'react-router-dom';
import SelfChitFormPage from '../SelfChitFormPage';

/*
 * This function is used to define the ViewSelfChitPage type.
*/
export default function ViewSelfChitPage() {
  const { id } = useParams();
  return <SelfChitFormPage mode="view" selfChitId={Number(id)} />;
}
