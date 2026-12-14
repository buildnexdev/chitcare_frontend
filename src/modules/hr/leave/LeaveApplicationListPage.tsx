/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file is used to create the leave application list page for the HR modules.
 */
import LeaveApplicationsView from './LeaveApplicationsView';

/* Create the leave application list page */
export default function LeaveApplicationListPage() {
  /* Create the return */
  return <LeaveApplicationsView mode="list" />;
}
