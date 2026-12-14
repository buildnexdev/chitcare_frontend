/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the add designation page.
 */
import { Navigate } from 'react-router-dom';

/*
 * This function is used to define the AddDesignationPage type.
*/
export default function AddDesignationPage() {
  return (
    <Navigate to="/organization/designation-management" replace state={{ openCreate: true }} />
  );
}
