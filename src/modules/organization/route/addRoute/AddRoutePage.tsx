/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the add route page.
 */
import { Navigate } from 'react-router-dom';

/*
 * This function is used to define the AddRoutePage type.
*/
export default function AddRoutePage() {
  return <Navigate to="/organization/route-management" replace state={{ openCreate: true }} />;
}
