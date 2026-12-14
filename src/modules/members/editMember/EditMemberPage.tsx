/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the edit member page for the members edit member.
 */
import { useParams } from 'react-router-dom';
import MemberFormPage from '../MemberFormPage';

/*
 * This function is used to define the EditMemberPage type.
*/
export default function EditMemberPage() {
  const { id } = useParams();
  const memberId = Number(id);
  return <MemberFormPage mode="edit" memberId={Number.isFinite(memberId) ? memberId : undefined} />;
}