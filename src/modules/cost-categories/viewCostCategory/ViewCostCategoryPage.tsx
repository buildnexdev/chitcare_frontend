/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the view cost category page for the cost categories view cost category.
 */
import { useParams } from 'react-router-dom';
import CostCategoryFormPage from '../CostCategoryFormPage';

/*
 * This function is used to define the ViewCostCategoryPage type.
*/
export default function ViewCostCategoryPage() {
  const { id } = useParams();
  return <CostCategoryFormPage mode="view" categoryId={Number(id)} />;
}