import { Gavel, MapPinned, Scale } from 'lucide-react';
import { Link } from 'react-router-dom';
import '../../styles/employee-list.css';

const suitFileLinks = [
  {
    label: 'Court Entry',
    path: '/suite-file-masters/courts',
    hint: 'Branch-wise court masters',
  },
  {
    label: 'Advocate Entry',
    path: '/suite-file-masters/advocates',
    hint: 'Appointed legal advocates',
  },
  {
    label: 'Suit Cause',
    path: '/suite-file-masters/suit-causes',
    hint: 'Case reason / category',
  },
  {
    label: 'Hand Over to Legal Department',
    path: '/suite-file-masters/legal-handovers',
    hint: 'Subscriber dues handover workflow',
  },
  {
    label: 'Suit File Information Entry',
    path: '/suite-file-masters/suit-files',
    hint: 'Filed suit case records',
  },
];

const placeLinks = [
  { label: 'Country Creation', path: '/places/countries' },
  { label: 'State Creation', path: '/places/states' },
  { label: 'District Creation', path: '/places/districts' },
  { label: 'City Creation', path: '/places/cities' },
  { label: 'Route Creation', path: '/places/routes' },
  { label: 'Area Creation', path: '/places/areas' },
];

export default function SuiteFileMastersHubPage() {
  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">Suite File Masters</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">
            Suit file management and geographic place masters.
          </p>
        </div>
      </div>

      <div className="row g-3">
        <div className="col-lg-7">
          <div className="role-table-wrap p-3 h-100">
            <div className="d-flex align-items-center gap-2 mb-3">
              <Scale size={18} />
              <h3 className="h6 mb-0">A. Suit File Management</h3>
            </div>
            <div className="list-group list-group-flush">
              {suitFileLinks.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className="list-group-item list-group-item-action d-flex justify-content-between align-items-start"
                >
                  <div>
                    <div className="fw-semibold">{item.label}</div>
                    <div className="small text-muted">{item.hint}</div>
                  </div>
                  <Gavel size={16} className="text-muted mt-1" />
                </Link>
              ))}
            </div>
          </div>
        </div>
        <div className="col-lg-5">
          <div className="role-table-wrap p-3 h-100">
            <div className="d-flex align-items-center gap-2 mb-3">
              <MapPinned size={18} />
              <h3 className="h6 mb-0">B. Places</h3>
            </div>
            <div className="list-group list-group-flush">
              {placeLinks.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className="list-group-item list-group-item-action"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
