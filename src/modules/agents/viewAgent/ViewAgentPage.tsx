import { useParams } from 'react-router-dom';
import AgentFormPage from '../AgentFormPage';

export default function ViewAgentPage() {
  const { id } = useParams();
  return <AgentFormPage mode="view" agentId={Number(id)} />;
}
