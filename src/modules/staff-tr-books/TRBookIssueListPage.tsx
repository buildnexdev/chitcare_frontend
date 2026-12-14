/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the trbook issue list page for the staff tr books.
 */
import { BookOpenCheck } from 'lucide-react';
import MasterCrudList, { MasterStack } from '../../components/masters/MasterCrudList';
import {
  staffTrBookIssueApi,
  type StaffTRBookIssueRecord,
} from '../../services/staffTrBookService';

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-GB');
};

/*
 * This function is used to define the TRBookIssueListPage type.
*/
export default function TRBookIssueListPage() {
  return (
    <MasterCrudList<StaffTRBookIssueRecord>
      icon={<BookOpenCheck size={18} />}
      title="TR Book Allotment"
      entityLabel="TR book allotment"
      basePath="/masters/tr-book-issues"
      addPath="/masters/tr-book-issues/new"
      addLabel="Allot TR Book"
      filters={[
        { key: 'bookSeries', label: 'Book Series', type: 'text', placeholder: 'Search book series' },
      ]}
      load={({ page, pageSize, filters }) =>
        staffTrBookIssueApi.list({
          page,
          pageSize,
          bookSeries: filters.bookSeries || undefined,
        })
      }
      columns={[
        {
          header: 'Book',
          render: (row) => <MasterStack title={row.bookSeries} sub={`Book No ${row.bookNo}`} />,
        },
        {
          header: 'Receipt Range',
          render: (row) =>
            row.fromNo !== null && row.toNo !== null ? `${row.fromNo} – ${row.toNo}` : '—',
        },
        { header: 'Allotted Date', render: (row) => formatDate(row.allottedDate) },
        { header: 'Allotted To', render: (row) => row.allottedToName ?? '—' },
      ]}
      idOf={(row) => row.issueId}
      nameOf={(row) => `${row.bookSeries} / Book ${row.bookNo}`}
      statusOf={(row) => row.status ?? ''}
      remove={staffTrBookIssueApi.remove}
    />
  );
}
