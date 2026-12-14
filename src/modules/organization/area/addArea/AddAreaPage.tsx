/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the add area page.
 */
import { Navigate } from 'react-router-dom';

/*
 * This function is used to define the AddAreaPage type.
*/
export default function AddAreaPage() {
  return <Navigate to="/organization/area-management" replace state={{ openCreate: true }} />;
}
