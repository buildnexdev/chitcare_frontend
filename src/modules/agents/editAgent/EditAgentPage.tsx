/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the edit agent page for the agents edit agent.
 */
import { useParams } from 'react-router-dom';
import AgentFormPage from '../AgentFormPage';

/*
 * This function is used to define the EditAgentPage type.
*/
export default function EditAgentPage() {
  const { id } = useParams();
  return <AgentFormPage mode="edit" agentId={Number(id)} />;
}
