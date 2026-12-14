/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the edit standard narration page for the standard narrations edit standard narration.
 */
import { useParams } from 'react-router-dom';
import StandardNarrationFormPage from '../StandardNarrationFormPage';

/*
 * This function is used to define the EditStandardNarrationPage type.
*/
export default function EditStandardNarrationPage() {
  const { id } = useParams();
  return <StandardNarrationFormPage mode="edit" narrationId={Number(id)} />;
}