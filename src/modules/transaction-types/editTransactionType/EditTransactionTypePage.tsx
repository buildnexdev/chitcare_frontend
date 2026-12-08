import { useParams } from 'react-router-dom';
import TransactionTypeFormPage from '../TransactionTypeFormPage';

export default function EditTransactionTypePage() {
  const { id } = useParams();
  return <TransactionTypeFormPage mode="edit" transactionTypeId={Number(id)} />;
}