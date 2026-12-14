/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the edit transaction type page for the transaction types edit transaction type.
 */
import { useParams } from 'react-router-dom';
import TransactionTypeFormPage from '../TransactionTypeFormPage';

/*
 * This function is used to define the EditTransactionTypePage type.
*/
export default function EditTransactionTypePage() {
  const { id } = useParams();
  return <TransactionTypeFormPage mode="edit" transactionTypeId={Number(id)} />;
}