import { useParams } from 'react-router-dom';
import CostCategoryFormPage from '../CostCategoryFormPage';

export default function ViewCostCategoryPage() {
  const { id } = useParams();
  return <CostCategoryFormPage mode="view" categoryId={Number(id)} />;
}