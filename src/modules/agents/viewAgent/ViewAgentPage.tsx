/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the view agent page for the agents view agent.
 */
import { useParams } from 'react-router-dom';
import AgentFormPage from '../AgentFormPage';

/*
 * This function is used to define the ViewAgentPage type.
*/
export default function ViewAgentPage() {
  const { id } = useParams();
  return <AgentFormPage mode="view" agentId={Number(id)} />;
}
