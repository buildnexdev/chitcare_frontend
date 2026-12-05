import '../../styles/employee-form.css';

type PlaceholderModulePageProps = {
  title: string;
  section?: string;
  description?: string;
};

export default function PlaceholderModulePage({
  title,
  section = 'Chit Care',
  description,
}: PlaceholderModulePageProps) {
  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">{title}</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">{section}</p>
        </div>
      </div>
      <div className="border rounded-3 p-4 bg-light">
        <p className="mb-2 fw-semibold">{title}</p>
        <p className="text-muted mb-0">
          {description ??
            `This module screen for ${title} under ${section} is scaffolded and ready for workflow implementation.`}
        </p>
      </div>
    </div>
  );
}
