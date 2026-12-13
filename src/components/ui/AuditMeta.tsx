import StatusBadge from './StatusBadge';

export type AuditMetaProps = {
  id?: string | number | null;
  isActive?: boolean | number | null;
  isPublish?: boolean | number | null;
  createdBy?: string | number | null;
  createdOn?: string | null;
  updatedBy?: string | number | null;
  updatedOn?: string | null;
  companyId?: string | number | null;
  branchId?: string | number | null;
  className?: string;
};

const flag = (value: boolean | number | null | undefined) =>
  value === true || value === 1;

const display = (value: string | number | null | undefined) => {
  if (value == null || value === '') return '—';
  return String(value);
};

const formatWhen = (value: string | null | undefined) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
};

export default function AuditMeta({
  id,
  isActive,
  isPublish,
  createdBy,
  createdOn,
  updatedBy,
  updatedOn,
  companyId,
  branchId,
  className = '',
}: AuditMetaProps) {
  const active = flag(isActive);
  const published = isPublish == null ? true : flag(isPublish);

  return (
    <div className={`ui-audit-meta ${className}`.trim()}>
      <div className="ui-audit-meta-badges">
        <StatusBadge tone={active ? 'success' : 'danger'}>
          {active ? 'Active' : 'Inactive'}
        </StatusBadge>
        <StatusBadge tone={published ? 'info' : 'neutral'}>
          {published ? 'Published' : 'Unpublished'}
        </StatusBadge>
        {id != null && id !== '' ? (
          <span className="ui-audit-meta-id">ID {display(id)}</span>
        ) : null}
      </div>
      <dl className="ui-audit-meta-grid">
        <div>
          <dt>Created</dt>
          <dd>
            {formatWhen(createdOn)}
            {createdBy != null && createdBy !== '' ? (
              <span className="ui-audit-meta-by"> · by {display(createdBy)}</span>
            ) : null}
          </dd>
        </div>
        <div>
          <dt>Updated</dt>
          <dd>
            {formatWhen(updatedOn)}
            {updatedBy != null && updatedBy !== '' ? (
              <span className="ui-audit-meta-by"> · by {display(updatedBy)}</span>
            ) : null}
          </dd>
        </div>
        {companyId != null && companyId !== '' ? (
          <div>
            <dt>Company</dt>
            <dd>{display(companyId)}</dd>
          </div>
        ) : null}
        {branchId != null && branchId !== '' ? (
          <div>
            <dt>Branch</dt>
            <dd>{display(branchId)}</dd>
          </div>
        ) : null}
      </dl>
    </div>
  );
}
