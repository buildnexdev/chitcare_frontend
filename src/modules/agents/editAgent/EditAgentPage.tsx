import { useParams } from 'react-router-dom';
import AgentFormPage from '../AgentFormPage';

export default function EditAgentPage() {
  const { id } = useParams();
  return <AgentFormPage mode="edit" agentId={Number(id)} />;
}
