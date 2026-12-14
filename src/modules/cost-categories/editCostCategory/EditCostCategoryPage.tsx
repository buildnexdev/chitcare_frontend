/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the edit cost category page for the cost categories edit cost category.
 */
import { useParams } from 'react-router-dom';
import CostCategoryFormPage from '../CostCategoryFormPage';

/*
 * This function is used to define the EditCostCategoryPage type.
*/
export default function EditCostCategoryPage() {
  const { id } = useParams();
  return <CostCategoryFormPage mode="edit" categoryId={Number(id)} />;
}