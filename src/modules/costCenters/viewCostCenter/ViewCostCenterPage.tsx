import { useParams } from 'react-router-dom';
import CostCenterFormPage from '../CostCenterFormPage';

export default function ViewCostCenterPage() {
  const { id } = useParams();
  return <CostCenterFormPage mode="view" costCenterId={Number(id)} />;
}