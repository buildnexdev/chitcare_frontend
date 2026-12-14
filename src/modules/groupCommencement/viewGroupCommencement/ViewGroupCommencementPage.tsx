/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the view group commencement page.
 */
import { useParams } from 'react-router-dom';
import GroupCommencementFormPage from '../GroupCommencementFormPage';

/*
 * This function is used to define the ViewGroupCommencementPage type.
*/
export default function ViewGroupCommencementPage() {
  const { id } = useParams();
  return <GroupCommencementFormPage mode="view" commencementId={Number(id)} />;
}
