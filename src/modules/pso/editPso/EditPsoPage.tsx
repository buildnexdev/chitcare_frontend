/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the edit pso page.
 */
import { useParams } from 'react-router-dom';
import PsoFormPage from '../PsoFormPage';

/*
 * This function is used to define the EditPsoPage type.
*/
export default function EditPsoPage() {
  const { id } = useParams();
  return <PsoFormPage mode="edit" psoId={Number(id)} />;
}
