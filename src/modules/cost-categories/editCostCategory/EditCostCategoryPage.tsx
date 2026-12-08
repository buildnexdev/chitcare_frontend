import { useParams } from 'react-router-dom';
import CostCategoryFormPage from '../CostCategoryFormPage';

export default function EditCostCategoryPage() {
  const { id } = useParams();
  return <CostCategoryFormPage mode="edit" categoryId={Number(id)} />;
}