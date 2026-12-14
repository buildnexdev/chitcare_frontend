/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the view guarantor page for the guarantors view guarantor.
 */
import { useParams } from 'react-router-dom';
import GuarantorFormPage from '../GuarantorFormPage';

/*
 * This function is used to define the ViewGuarantorPage type.
*/
export default function ViewGuarantorPage() {
  const { id } = useParams();
  return <GuarantorFormPage mode="view" guarantorId={Number(id)} />;
}
