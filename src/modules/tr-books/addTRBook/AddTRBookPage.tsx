/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the add trbook page for the tr books add trbook.
 */
import { Navigate } from 'react-router-dom';

/*
 * This function is used to define the AddTRBookPage type.
*/
export default function AddTRBookPage() {
  return <Navigate to="/masters/tr-book-management" replace state={{ openCreate: true }} />;
}
