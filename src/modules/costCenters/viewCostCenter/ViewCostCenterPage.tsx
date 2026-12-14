/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the view cost center page for the cost centers view cost center.
 */
import { useParams } from 'react-router-dom';
import CostCenterFormPage from '../CostCenterFormPage';

/*
 * This function is used to define the ViewCostCenterPage type.
*/
export default function ViewCostCenterPage() {
  const { id } = useParams();
  return <CostCenterFormPage mode="view" costCenterId={Number(id)} />;
}