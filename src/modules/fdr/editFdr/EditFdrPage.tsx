/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the edit fdr page.
 */
import { useParams } from 'react-router-dom';
import FdrFormPage from '../FdrFormPage';

/*
 * This function is used to define the EditFdrPage type.
*/
export default function EditFdrPage() {
  const { id } = useParams();
  return <FdrFormPage mode="edit" fdrId={Number(id)} />;
}
