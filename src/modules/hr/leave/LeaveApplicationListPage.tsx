/*
  AUTHOR : Buildnexdev Team
  DATE : 13/12/2026
  DESCRIPTION : This file is used to create the leave application list page for the HR modules.
*/
import LeaveApplicationsView from './LeaveApplicationsView';

/* Create the leave application list page */
export default function LeaveApplicationListPage() {
  /* Create the return */
  return <LeaveApplicationsView mode="list" />;
}
