/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the self chit management page for the subscribers.
 */
import { Navigate } from 'react-router-dom';

/*
 * This function is used to define the SelfChitManagementPage type.
*/
export default function SelfChitManagementPage() {
  return <Navigate to="/masters/members/self-chit-entry-list" replace />;
}
