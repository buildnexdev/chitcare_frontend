/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the edit cost center page for the cost centers edit cost center.
 */
import { useParams } from 'react-router-dom';
import CostCenterFormPage from '../CostCenterFormPage';

/*
 * This function is used to define the EditCostCenterPage type.
*/
export default function EditCostCenterPage() {
  const { id } = useParams();
  return <CostCenterFormPage mode="edit" costCenterId={Number(id)} />;
}