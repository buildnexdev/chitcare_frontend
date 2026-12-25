/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the account tree page for the accounts.
 */
import {
  ChevronDown,
  ChevronRight,
  FileText,
  Folder,
  FolderOpen,
  FolderTree,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { LoadingSpinner } from '../../components/ui';
import { MasterSection } from '../../components/masters/MasterForm';
import { getApiMessage } from '../../services/apiEnvelope';
import { accountApi, type AccountTreeNode } from '../../services/accountService';
import { branchApi, type BranchRecord } from '../../services/branchService';
import '../../styles/employee-form.css';
import '../../styles/list-views.css';
import '../../styles/self-chit-form.css';
import '../../styles/master-crud.css';
import '../../styles/account-tree.css';

/*
 * This function is used to define the countLeaves type.
*/
const countLeaves = (node: AccountTreeNode): number =>
  node.children.reduce(
    (sum, child) => sum + (child.type === 'group' ? countLeaves(child) : 1),
    0
  );

/*
 * This function is used to define the TreeItem type.
*/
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
  const leaves = isGroup ? countLeaves(node) : 0;

  return (
    <div className="at-node">
      <button
        type="button"
        className={`at-row ${isGroup ? 'is-group' : 'is-account'} depth-${Math.min(depth, 3)}`}
        style={{ paddingLeft: 12 + depth * 20 }}
        aria-expanded={hasChildren ? isOpen : undefined}
        onClick={() => {
          if (hasChildren) onToggle(node.id);
        }}
      >
        <span className="at-toggle">
          {hasChildren ? (
            isOpen ? (
              <ChevronDown size={14} />
            ) : (
              <ChevronRight size={14} />
            )
          ) : null}
        </span>
        <span className="at-icon">
          {isGroup ? (
            isOpen && hasChildren ? (
              <FolderOpen size={15} />
            ) : (
              <Folder size={15} />
            )
          ) : (
            <FileText size={14} />
          )}
        </span>
        <span className="at-label">{node.label}</span>
        {isGroup ? (
          <span className="at-count" title="Ledger accounts">
            {leaves}
          </span>
        ) : null}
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

/*
 * This function is used to define the AccountTreePage type.
*/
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

  const stats = useMemo(() => {
    let groups = 0;
    let ledgers = 0;
    const walk = (items: AccountTreeNode[]) => {
      for (const item of items) {
        if (item.type === 'group') groups += 1;
        else ledgers += 1;
        walk(item.children);
      }
    };
    walk(nodes);
    return { groups, ledgers };
  }, [nodes]);

  const toggle = (id: string) => {
    setExpanded((current) => ({ ...current, [id]: !(current[id] ?? false) }));
  };

  return (
    <div className="sc-page at-page">
      <section className="sc-card">
        <header className="at-toolbar">
          <div className="at-toolbar-title">
            <span className="lv-head-icon" aria-hidden="true">
              <FolderTree size={18} />
            </span>
            <h1 className="sc-title">Account Tree</h1>
          </div>
          <label className="at-branch" htmlFor="tree-branch">
            <span className="visually-hidden">Branch Name</span>
            <select
              id="tree-branch"
              className="form-select"
              aria-label="Branch Name"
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
          </label>
        </header>

        <MasterSection icon={<FolderTree size={14} />} title="Hierarchy">
          {nodes.length ? (
            <div className="d-flex flex-wrap gap-2 mb-2">
              <span className="mc-badge">
                <Folder size={11} className="me-1" />
                {stats.groups} groups
              </span>
              <span className="mc-badge is-success">
                <FileText size={11} className="me-1" />
                {stats.ledgers} ledger accounts
              </span>
            </div>
          ) : null}

          {error ? <div className="alert alert-danger py-2">{error}</div> : null}

          <div className="at-panel">
            {loadingTree ? (
              <div className="at-empty">
                <LoadingSpinner label="Loading account tree…" size="sm" />
              </div>
            ) : !branchId ? (
              <div className="at-empty">Select a branch to view the tree.</div>
            ) : nodes.length === 0 ? (
              <div className="at-empty">No account groups or ledgers found for this branch.</div>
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
        </MasterSection>
      </section>
    </div>
  );
}
