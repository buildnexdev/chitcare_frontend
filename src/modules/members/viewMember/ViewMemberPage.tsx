/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the view member page for the members view member.
 */
import { useParams } from 'react-router-dom';
import MemberFormPage from '../MemberFormPage';

/*
 * This function is used to define the ViewMemberPage type.
*/
export default function ViewMemberPage() {
  const { id } = useParams();
  const memberId = Number(id);
  return <MemberFormPage mode="view" memberId={Number.isFinite(memberId) ? memberId : undefined} />;
}