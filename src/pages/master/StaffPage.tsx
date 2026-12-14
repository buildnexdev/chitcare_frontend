/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the staff page for the pages master.
 */
import EmployeeListPage from '../hr/EmployeeListPage';

/*
 * This function is used to define the StaffPage type.
*/
export default function StaffPage() {
  return (
    <EmployeeListPage
      title="Staff"
      subtitle="Manage staff profiles, roles, and access under Master"
      entityLabel="staff"
    />
  );
}
