/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the salary payment list page for the hr payroll.
 */
import SalaryPaymentsView from './SalaryPaymentsView';

/*
 * This function is used to define the SalaryPaymentListPage type.
*/
export default function SalaryPaymentListPage() {
  return <SalaryPaymentsView mode="list" />;
}
