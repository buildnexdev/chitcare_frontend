/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the edit trbook issue page for the staff tr books edit trbook issue.
 */
import { useParams } from 'react-router-dom';
import TRBookIssueFormPage from '../TRBookIssueFormPage';

/*
 * This function is used to define the EditTRBookIssuePage type.
*/
export default function EditTRBookIssuePage() {
  const { id } = useParams();
  return <TRBookIssueFormPage mode="edit" issueId={Number(id)} />;
}
