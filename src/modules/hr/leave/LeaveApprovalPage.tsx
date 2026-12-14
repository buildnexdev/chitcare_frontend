/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the leave approval page for the hr leave.
 */
import LeaveApplicationsView from './LeaveApplicationsView';

/*
 * This function is used to define the LeaveApprovalPage type.
*/
export default function LeaveApprovalPage() {
  return <LeaveApplicationsView mode="approval" />;
}
