/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the view fdr page.
 */
import { useParams } from 'react-router-dom';
import FdrFormPage from '../FdrFormPage';

/*
 * This function is used to define the ViewFdrPage type.
*/
export default function ViewFdrPage() {
  const { id } = useParams();
  return <FdrFormPage mode="view" fdrId={Number(id)} />;
}
