/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the edit guarantor page for the guarantors edit guarantor.
 */
import { useParams } from 'react-router-dom';
import GuarantorFormPage from '../GuarantorFormPage';

/*
 * This function is used to define the EditGuarantorPage type.
*/
export default function EditGuarantorPage() {
  const { id } = useParams();
  return <GuarantorFormPage mode="edit" guarantorId={Number(id)} />;
}
