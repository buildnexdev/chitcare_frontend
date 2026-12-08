import { ChevronDown, ChevronRight, FolderTree, Minus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { PageHeader } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { accountApi, type AccountTreeNode } from '../../services/accountService';
import { branchApi, type BranchRecord } from '../../services/branchService';
import '../../styles/employee-form.css';

const TreeItem = ({
  node,
  depth = 0,
  expanded,
  onToggle,
}: {
  node: AccountTreeNode;
  depth?: number;
  expanded: Record<string, boolean>;
  onToggle: (id: string) => void;
}) => {
  const hasChildren = node.children.length > 0;
  const isOpen = expanded[node.id] ?? depth < 1;
  const isGroup = node.type === 'group';

  return (
    <div className="account-tree-node">
      <button
        type="button"
        className={`account-tree-row ${isGroup ? 'is-group' : 'is-account'}`}
        style={{ paddingLeft: 12 + depth * 18 }}
        onClick={() => {
          if (hasChildren) onToggle(node.id);
        }}
      >
        <span className="account-tree-toggle">
          {hasChildren ? (
            isOpen ? (
              <ChevronDown size={14} />
            ) : (
              <ChevronRight size={14} />
            )
          ) : (
            <Minus size={12} />
          )}
        </span>
        <span className="account-tree-label">{node.label}</span>
      </button>
      {hasChildren && isOpen
        ? node.children.map((child) => (
            <TreeItem
              key={child.id}
              node={child}
              depth={depth + 1}
              expanded={expanded}
              onToggle={onToggle}
            />
          ))
        : null}
    </div>
  );
};

export default function AccountTreePage() {
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [branchId, setBranchId] = useState('');
  const [nodes, setNodes] = useState<AccountTreeNode[]>([]);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [loadingBranches, setLoadingBranches] = useState(true);
  const [loadingTree, setLoadingTree] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      setLoadingBranches(true);
      try {
        const result = await branchApi.list({ page: 1, pageSize: 200 });
        const list = result.data ?? [];
        setBranches(list);
        if (list[0]) setBranchId(String(list[0].branchID));
      } catch {
        setBranches([]);
      } finally {
        setLoadingBranches(false);
      }
    })();
  }, []);

  const loadTree = useCallback(async (id: string) => {
    if (!id) {
      setNodes([]);
      return;
    }
    setLoadingTree(true);
    setError(null);
    try {
      const result = await accountApi.tree(Number(id));
      setNodes(result.nodes ?? []);
      const open: Record<string, boolean> = {};
      for (const node of result.nodes ?? []) {
        open[node.id] = true;
      }
      setExpanded(open);
    } catch (err: unknown) {
      setNodes([]);
      setError(getApiMessage(err, 'Unable to load account tree.'));
    } finally {
      setLoadingTree(false);
    }
  }, []);

  useEffect(() => {
    if (branchId) void loadTree(branchId);
  }, [branchId, loadTree]);

  const toggle = (id: string) => {
    setExpanded((current) => ({ ...current, [id]: !current[id] }));
  };

  const expandAll = () => {
    const walk = (items: AccountTreeNode[], map: Record<string, boolean>) => {
      for (const item of items) {
        if (item.children.length) {
          map[item.id] = true;
          walk(item.children, map);
        }
      }
    };
    const map: Record<string, boolean> = {};
    walk(nodes, map);
    setExpanded(map);
  };

  const collapseAll = () => setExpanded({});

  return (
    <div className="emp-page">
      <PageHeader
        title="Account Tree"
        description="Browse the full account group hierarchy and ledger accounts for a branch."
      />

      <div className="emp-entry-form" style={{ maxWidth: 860 }}>
        <div className="emp-entry-card">
          <div className="emp-entry-card-head">
            <span className="emp-entry-card-icon">
              <FolderTree size={16} />
            </span>
            <div className="flex-grow-1">
              <h3 className="emp-entry-card-title">Account Tree</h3>
              <p className="emp-entry-card-sub mb-0">
                Root groups, child groups, and ledger accounts
              </p>
            </div>
          </div>

          <div className="row g-3 align-items-end mb-3">
            <div className="col-md-6">
              <label className="form-label">
                Branch Name <span className="text-danger">*</span>
              </label>
              <select
                className="form-select"
                value={branchId}
                disabled={loadingBranches || loadingTree}
                onChange={(event) => setBranchId(event.target.value)}
              >
                <option value="">Select branch</option>
                {branches.map((branch) => (
                  <option key={branch.branchID} value={branch.branchID}>
                    {branch.branchName}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-auto d-flex gap-2">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                disabled={!nodes.length}
                onClick={expandAll}
              >
                Expand All
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                disabled={!nodes.length}
                onClick={collapseAll}
              >
                Collapse All
              </button>
            </div>
          </div>

          {error ? <div className="alert alert-danger py-2">{error}</div> : null}

          <div className="account-tree-panel">
            {loadingTree ? (
              <p className="text-muted mb-0 py-3 text-center">Loading account tree…</p>
            ) : !branchId ? (
              <p className="text-muted mb-0 py-3 text-center">Select a branch to view the tree.</p>
            ) : nodes.length === 0 ? (
              <p className="text-muted mb-0 py-3 text-center">
                No account groups or ledgers found for this branch.
              </p>
            ) : (
              nodes.map((node) => (
                <TreeItem
                  key={node.id}
                  node={node}
                  expanded={expanded}
                  onToggle={toggle}
                />
              ))
            )}
          </div>
        </div>
      </div>

      <style>{`
        .account-tree-panel {
          border: 1px solid rgba(15, 23, 42, 0.08);
          border-radius: 12px;
          background: #f8fafc;
          padding: 8px 0;
          max-height: 70vh;
          overflow: auto;
        }
        .account-tree-row {
          width: 100%;
          border: 0;
          background: transparent;
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 7px 12px;
          text-align: left;
          color: #1d4ed8;
          font-size: 0.92rem;
        }
        .account-tree-row.is-group {
          font-weight: 600;
          color: #1e3a8a;
        }
        .account-tree-row.is-account {
          font-weight: 500;
          color: #2563eb;
        }
        .account-tree-row:hover {
          background: rgba(37, 99, 235, 0.06);
        }
        .account-tree-toggle {
          width: 16px;
          display: inline-flex;
          justify-content: center;
          color: #64748b;
        }
        .account-tree-label {
          line-height: 1.3;
        }
      `}</style>
    </div>
  );
}
