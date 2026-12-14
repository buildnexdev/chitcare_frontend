/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the guarantor registration page for the guarantors guarantor registration.
 */
import { Navigate } from 'react-router-dom';

/*
 * This function is used to define the GuarantorRegistrationPage type.
*/
export default function GuarantorRegistrationPage() {
  return <Navigate to="/masters/guarantor-management/add" replace />;
}
