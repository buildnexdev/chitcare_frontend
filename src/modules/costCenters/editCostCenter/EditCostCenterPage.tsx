import { useParams } from 'react-router-dom';
import CostCenterFormPage from '../CostCenterFormPage';

export default function EditCostCenterPage() {
  const { id } = useParams();
  return <CostCenterFormPage mode="edit" costCenterId={Number(id)} />;
}