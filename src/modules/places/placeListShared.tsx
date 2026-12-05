import { Eye, Pencil, Power, Search } from 'lucide-react';

export function PlaceRowActions({
  inactive,
  onView,
  onEdit,
  onDeactivate,
}: {
  inactive: boolean;
  onView: () => void;
  onEdit: () => void;
  onDeactivate: () => void;
}) {
  return (
    <div className="d-flex justify-content-end gap-2">
      <button type="button" className="btn btn-sm btn-outline-secondary" title="View" onClick={onView}>
        <Eye size={14} />
      </button>
      <button type="button" className="btn btn-sm btn-outline-primary" title="Edit" onClick={onEdit}>
        <Pencil size={14} />
      </button>
      <button
        type="button"
        className="btn btn-sm btn-outline-danger"
        title="Deactivate"
        disabled={inactive}
        onClick={() => void onDeactivate()}
      >
        <Power size={14} />
      </button>
    </div>
  );
}

export function PlaceSearchBar({
  search,
  setSearch,
  placeholder,
  onSearch,
}: {
  search: string;
  setSearch: (value: string) => void;
  placeholder: string;
  onSearch: () => void;
}) {
  return (
    <>
      <div className="input-group page-header-search">
        <span className="input-group-text bg-white">
          <Search size={16} />
        </span>
        <input
          type="search"
          className="form-control"
          placeholder={placeholder}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onSearch();
          }}
        />
      </div>
      <button type="button" className="btn btn-outline-secondary" onClick={onSearch}>
        Search
      </button>
    </>
  );
}