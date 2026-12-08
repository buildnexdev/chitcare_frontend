import { EmptyState, PageHeader } from '../../components/ui';

type PlaceholderModulePageProps = {
  title: string;
  section?: string;
  description?: string;
};

export default function PlaceholderModulePage({
  title,
  section = 'Chit Solution',
  description,
}: PlaceholderModulePageProps) {
  return (
    <div>
      <PageHeader
        title={title}
        description={`${section} · Scaffolded module screen.`}
      />
      <EmptyState
        title={title}
        description={
          description ??
          `This module screen for ${title} under ${section} is scaffolded and ready for workflow implementation.`
        }
      />
    </div>
  );
}
