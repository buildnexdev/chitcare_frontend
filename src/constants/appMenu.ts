export type AppMenuLeaf = {
  label: string;
  path: string;
  page?:
    | 'dashboard'
    | 'branch'
    | 'department'
    | 'designation'
    | 'area'
    | 'route'
    | 'branchSettings'
    | 'staff'
    | 'role'
    | 'customer'
    | 'chitGroup'
    | 'chitGroupCreate'
    | 'pso'
    | 'fdr'
    | 'groupCommencement'
    | 'groupSubscribers'
    | 'guarantor'
    | 'agent'
    | 'accountGroup'
    | 'account'
    | 'costCategory'
    | 'costCenter'
    | 'standardNarration'
    | 'transactionType'
    | 'accountBudget'
    | 'bank'
    | 'trBook'
    | 'suiteFileMasters'
    | 'court'
    | 'advocate'
    | 'suitCause'
    | 'legalHandover'
    | 'suitFile'
    | 'placeCountry'
    | 'placeState'
    | 'placeDistrict'
    | 'placeCity'
    | 'placeRoute'
    | 'placeArea'
    | 'generalSettings'
    | 'accountsPosting'
    | 'footerConfiguration'
    | 'receiptCancellation'
    | 'userManagement'
    | 'userAccessControl'
    | 'assignUserRights'
    | 'loginHistory'
    | 'auditLogs'
    | 'module';
};

export type AppMenuNode = {
  label: string;
  children: Array<AppMenuLeaf | AppMenuNode>;
};

export type AppMenuSection = {
  id: string;
  label: string;
  children: Array<AppMenuLeaf | AppMenuNode>;
};

const leaf = (
  section: string,
  label: string,
  page: AppMenuLeaf['page'] = 'module',
  slugOverride?: string
): AppMenuLeaf => {
  const slug =
    slugOverride ??
    label
      .toLowerCase()
      .replace(/&/g, 'and')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  return {
    label,
    path: `/${section}/${slug}`,
    page,
  };
};

const nestLeaf = (
  section: string,
  group: string,
  label: string,
  page: AppMenuLeaf['page'] = 'module',
  slugOverride?: string
): AppMenuLeaf => {
  const groupSlug = group
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const slug =
    slugOverride ??
    label
      .toLowerCase()
      .replace(/&/g, 'and')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  return {
    label,
    path: `/${section}/${groupSlug}/${slug}`,
    page,
  };
};

const pathLeaf = (
  path: string,
  label: string,
  page: AppMenuLeaf['page'] = 'module'
): AppMenuLeaf => ({
  label,
  path,
  page,
});

const pathMatchesLeaf = (pathname: string, leafPath: string) =>
  pathname === leafPath || pathname.startsWith(`${leafPath}/`);

export const appMenu: AppMenuSection[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    children: [leaf('dashboard', 'Overview', 'dashboard', 'overview')],
  },
  {
    id: 'organization',
    label: 'Organization',
    children: [
      leaf('organization', 'Company Profile'),
      leaf('organization', 'Branch Management', 'branch'),
      leaf('organization', 'Department Management', 'department'),
      leaf('organization', 'Designation Management', 'designation'),
      leaf('organization', 'Area Management', 'area'),
      leaf('organization', 'Route Management', 'route'),
      leaf('organization', 'Branch-wise Settings', 'branchSettings'),
    ],
  },
  {
    id: 'masters',
    label: 'Masters',
    children: [
      leaf('masters', 'Member Management', 'customer'),
      leaf('masters', 'Guarantor Management', 'guarantor'),
      leaf('masters', 'Agent Management', 'agent'),
      leaf('masters', 'Staff Management', 'staff'),
      leaf('masters', 'Account Groups', 'accountGroup'),
      leaf('masters', 'Accounts', 'account'),
      leaf('masters', 'Cost Categories', 'costCategory'),
      leaf('masters', 'Cost Centers', 'costCenter'),
      leaf('masters', 'Standard Narrations', 'standardNarration'),
      leaf('masters', 'Transaction Types', 'transactionType'),
      leaf('masters', 'Account Budgets', 'accountBudget'),
      leaf('masters', 'Banks', 'bank'),
      leaf('masters', 'TR Book Management', 'trBook'),
    ],
  },
  {
    id: 'suite-file-masters',
    label: 'Suite File Masters',
    children: [
      pathLeaf('/suite-file-masters/overview', 'Overview', 'suiteFileMasters'),
      pathLeaf('/suite-file-masters/courts', 'Court Entry', 'court'),
      pathLeaf('/suite-file-masters/advocates', 'Advocate Entry', 'advocate'),
      pathLeaf('/suite-file-masters/suit-causes', 'Suit Cause', 'suitCause'),
      pathLeaf('/suite-file-masters/legal-handovers', 'Legal Handover', 'legalHandover'),
      pathLeaf('/suite-file-masters/suit-files', 'Suit Files', 'suitFile'),
      {
        label: 'Places',
        children: [
          pathLeaf('/places/countries', 'Countries', 'placeCountry'),
          pathLeaf('/places/states', 'States', 'placeState'),
          pathLeaf('/places/districts', 'Districts', 'placeDistrict'),
          pathLeaf('/places/cities', 'Cities', 'placeCity'),
          pathLeaf('/places/routes', 'Routes', 'placeRoute'),
          pathLeaf('/places/areas', 'Areas', 'placeArea'),
        ],
      },
      {
        label: 'Subscriber Management',
        children: [
          pathLeaf('/subscriber/subscriber-list', 'Subscriber List', 'customer'),
          pathLeaf('/subscriber/member-registration', 'Member Registration'),
          pathLeaf('/subscriber/enrollment-management', 'Enrollment Management'),
          pathLeaf('/subscriber/self-chit-management', 'Self Chit Management'),
          pathLeaf('/subscriber/subscriber-ledger', 'Subscriber Ledger'),
          pathLeaf('/subscriber/subscriber-account-copy', 'Subscriber Account Copy'),
          pathLeaf('/subscriber/member-transfers', 'Member Transfers'),
          pathLeaf('/subscriber/member-removal', 'Member Removal'),
        ],
      },
      {
        label: 'Guarantor Management',
        children: [
          pathLeaf('/guarantor/guarantor-list', 'Guarantor List', 'guarantor'),
          pathLeaf('/guarantor/guarantor-registration', 'Guarantor Registration'),
          pathLeaf('/guarantor/guarantor-search', 'Guarantor Search'),
          pathLeaf('/guarantor/surety-forms', 'Surety Forms'),
          pathLeaf('/guarantor/surety-approval', 'Surety Approval'),
          pathLeaf('/guarantor/chit-pledge-information', 'Chit Pledge Information'),
        ],
      },
    ],
  },
  {
    id: 'chit-group',
    label: 'Chit Group Management',
    children: [
      pathLeaf('/masters/chit-group-management', 'Chit Group List', 'chitGroup'),
      pathLeaf('/chit-group/pso-information', 'PSO Information', 'pso'),
      pathLeaf('/chit-group/fdr-information', 'FDR Information', 'fdr'),
      pathLeaf('/chit-group/group-commencement', 'Group Commencement', 'groupCommencement'),
      pathLeaf('/chit-group/group-subscribers', 'Group Subscribers', 'groupSubscribers'),
      leaf('chit-group', 'Group Account Statement'),
    ],
  },
  {
    id: 'auction',
    label: 'Auction Management',
    children: [
      leaf('auction', 'Auction Schedule'),
      leaf('auction', 'Auction Entry'),
      leaf('auction', 'Auction Register'),
      leaf('auction', 'Bid Offer Letters'),
      leaf('auction', 'Bid Register'),
      leaf('auction', 'Group-wise Auction History'),
      leaf('auction', 'Bid Payment'),
      leaf('auction', 'Bid Advance'),
      leaf('auction', 'Dividend Management'),
      leaf('auction', 'Auction Minutes'),
    ],
  },
  {
    id: 'collection',
    label: 'Collection Management',
    children: [
      leaf('collection', 'Member Receipt'),
      leaf('collection', 'Daily Collection'),
      leaf('collection', 'Daily Adjustment Receipt'),
      leaf('collection', 'Weekly Collection'),
      leaf('collection', 'Self Chit Receipt'),
      leaf('collection', 'Advance Receipt'),
      leaf('collection', 'Advance Adjustment'),
      leaf('collection', 'Collection Register'),
      leaf('collection', 'Pending Collections'),
      leaf('collection', 'Collection History'),
    ],
  },
  {
    id: 'transaction',
    label: 'Transaction Management',
    children: [
      leaf('transaction', 'Subscription Refund'),
      leaf('transaction', 'Payments to Subscribers'),
      leaf('transaction', 'Received Cheques'),
      leaf('transaction', 'Issued Cheques'),
      leaf('transaction', 'Credit Balance Return'),
      leaf('transaction', 'Member Transfer'),
      leaf('transaction', 'Member Removal'),
      leaf('transaction', 'Re-allotment'),
      leaf('transaction', 'Penalties'),
      leaf('transaction', 'Bad Debt Declaration'),
    ],
  },
  {
    id: 'agent',
    label: 'Agent Management',
    children: [
      leaf('agent', 'Agent List'),
      leaf('agent', 'Agent Registration'),
      leaf('agent', 'Agent Opening Balance'),
      leaf('agent', 'Agent Ledger'),
      leaf('agent', 'Agent Commission Bills'),
      leaf('agent', 'Agent Commission Payments'),
      leaf('agent', 'Agent Advance Payments'),
      leaf('agent', 'Agent Outstanding'),
    ],
  },
  {
    id: 'tr',
    label: 'TR Management',
    children: [
      leaf('tr', 'TR Book Entry'),
      leaf('tr', 'TR Book List'),
      leaf('tr', 'TR Book Issue'),
      leaf('tr', 'Stock on Hand'),
      leaf('tr', 'Running Book Verification'),
      leaf('tr', 'Book ID Verification'),
      leaf('tr', 'Completed Book List'),
      leaf('tr', 'TR Delay Report'),
      leaf('tr', 'TR Missing Report'),
    ],
  },
  {
    id: 'financial',
    label: 'Financial Management',
    children: [
      {
        label: 'Cash Management',
        children: [
          nestLeaf('financial', 'Cash Management', 'Cash Receipts'),
          nestLeaf('financial', 'Cash Management', 'Cash Payments'),
          nestLeaf('financial', 'Cash Management', 'Petty Cash Receipts'),
          nestLeaf('financial', 'Cash Management', 'Petty Cash Payments'),
        ],
      },
      {
        label: 'Bank Management',
        children: [
          nestLeaf('financial', 'Bank Management', 'Bank Deposits'),
          nestLeaf('financial', 'Bank Management', 'Bank Payments'),
          nestLeaf('financial', 'Bank Management', 'Bank Reconciliation'),
        ],
      },
      {
        label: 'Voucher Management',
        children: [nestLeaf('financial', 'Voucher Management', 'Journal Vouchers')],
      },
      {
        label: 'Financial Accounts',
        children: [
          nestLeaf('financial', 'Financial Accounts', 'Account Ledger'),
          nestLeaf('financial', 'Financial Accounts', 'Cash Book'),
          nestLeaf('financial', 'Financial Accounts', 'Day Book'),
          nestLeaf('financial', 'Financial Accounts', 'Bank Book'),
          nestLeaf('financial', 'Financial Accounts', 'Petty Cash Book'),
          nestLeaf('financial', 'Financial Accounts', 'Trial Balance'),
          nestLeaf('financial', 'Financial Accounts', 'Profit & Loss'),
          nestLeaf('financial', 'Financial Accounts', 'Balance Sheet'),
          nestLeaf('financial', 'Financial Accounts', 'Vertical Balance Sheet'),
        ],
      },
    ],
  },
  {
    id: 'hr',
    label: 'HR Management',
    children: [
      leaf('hr', 'Employee Information', 'staff'),
      leaf('hr', 'Employee Advances'),
      leaf('hr', 'Employee Recoveries'),
      leaf('hr', 'Employee Allowances'),
      leaf('hr', 'Employee Attendance'),
      leaf('hr', 'Employee Bank Accounts'),
      leaf('hr', 'Employee Payslip'),
      leaf('hr', 'Salary Statements'),
    ],
  },
  {
    id: 'legal',
    label: 'Legal / Suite File Management',
    children: [
      pathLeaf('/suite-file-masters/courts', 'Court Entry', 'court'),
      pathLeaf('/suite-file-masters/advocates', 'Advocate Entry', 'advocate'),
      pathLeaf('/suite-file-masters/suit-causes', 'Suit Cause', 'suitCause'),
      pathLeaf('/suite-file-masters/legal-handovers', 'Legal Department Handover', 'legalHandover'),
      pathLeaf('/suite-file-masters/suit-files', 'Suite File Information', 'suitFile'),
      leaf('legal', 'Court Diary'),
      leaf('legal', 'Decree Details'),
      leaf('legal', 'E.P Declaration', 'module', 'ep-declaration'),
      leaf('legal', 'E.P Attachments', 'module', 'ep-attachments'),
      leaf('legal', 'Suite File Expenses'),
      leaf('legal', 'Suite File Settlement'),
      leaf('legal', 'E.P Closing', 'module', 'ep-closing'),
      leaf('legal', 'Suite Filed Receipts'),
    ],
  },
  {
    id: 'mis',
    label: 'MIS & Reports',
    children: [
      leaf('mis', 'Enrollment Reports'),
      leaf('mis', 'Collection Reports'),
      leaf('mis', 'Auction Reports'),
      leaf('mis', 'Outstanding Reports'),
      leaf('mis', 'Cheque Reports'),
      leaf('mis', 'Adjustment Reports'),
      leaf('mis', 'Removal Member Reports'),
      leaf('mis', 'Payment Reports'),
      leaf('mis', 'Agent Reports'),
      leaf('mis', 'Guarantor Reports'),
      leaf('mis', 'Financial Reports'),
    ],
  },
  {
    id: 'notices',
    label: 'Notices Management',
    children: [
      leaf('notices', 'Auction Notices'),
      leaf('notices', 'Reminder Notices'),
      leaf('notices', 'Cheque Return Letters'),
      leaf('notices', 'Legal Notices'),
      leaf('notices', 'Notice Templates'),
      leaf('notices', 'Specimen Notices'),
      leaf('notices', 'Notices Issued Register'),
    ],
  },
  {
    id: 'user-access',
    label: 'User Management',
    children: [
      leaf('user-access', 'Role Management', 'role'),
      leaf('user-access', 'User Management', 'userManagement'),
      leaf('user-access', 'User Access Control', 'userAccessControl'),
      leaf('user-access', 'Assign User Rights', 'assignUserRights'),
      leaf('user-access', 'Login History', 'loginHistory'),
      leaf('user-access', 'Audit Logs', 'auditLogs'),
    ],
  },
  {
    id: 'settings',
    label: 'Settings & Utilities',
    children: [
      leaf('settings', 'General Settings', 'generalSettings'),
      leaf('settings', 'Accounts Posting', 'accountsPosting'),
      leaf('settings', 'Footer Configuration', 'footerConfiguration'),
      leaf('settings', 'Wrong Postings'),
      leaf('settings', 'Receipt Cancellation', 'receiptCancellation'),
      leaf('settings', 'Database Backup'),
      leaf('settings', 'Notification Settings'),
      leaf('settings', 'System Configuration'),
    ],
  },
];

const isLeaf = (node: AppMenuLeaf | AppMenuNode): node is AppMenuLeaf =>
  'path' in node;

export const flattenMenuLeaves = (sections: AppMenuSection[] = appMenu): AppMenuLeaf[] => {
  const leaves: AppMenuLeaf[] = [];
  const seen = new Set<string>();

  const walk = (nodes: Array<AppMenuLeaf | AppMenuNode>) => {
    for (const node of nodes) {
      if (isLeaf(node)) {
        if (seen.has(node.path)) continue;
        seen.add(node.path);
        leaves.push(node);
      } else {
        walk(node.children);
      }
    }
  };

  for (const section of sections) {
    walk(section.children);
  }

  return leaves;
};

export const menuLeaves = flattenMenuLeaves();

export { pathMatchesLeaf };

export const findMenuLeaf = (pathname: string): AppMenuLeaf | undefined => {
  const exact = menuLeaves.find((item) => item.path === pathname);
  if (exact) return exact;
  return menuLeaves
    .filter((item) => pathMatchesLeaf(pathname, item.path))
    .sort((a, b) => b.path.length - a.path.length)[0];
};

export const findMenuSection = (pathname: string): AppMenuSection | undefined =>
  appMenu.find((section) =>
    flattenMenuLeaves([section]).some((item) => pathMatchesLeaf(pathname, item.path))
  );

export const findMenuParentLabel = (pathname: string): string | undefined => {
  for (const section of appMenu) {
    for (const child of section.children) {
      if (isLeaf(child)) {
        if (pathMatchesLeaf(pathname, child.path)) return section.label;
      } else {
        for (const nested of child.children) {
          if (isLeaf(nested) && pathMatchesLeaf(pathname, nested.path)) {
            return `${section.label} / ${child.label}`;
          }
        }
      }
    }
  }
  return undefined;
};
