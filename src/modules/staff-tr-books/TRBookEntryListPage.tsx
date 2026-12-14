/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the trbook entry list page for the staff tr books.
 */
import { BookMarked } from 'lucide-react';
import MasterCrudList, { MasterStack } from '../../components/masters/MasterCrudList';
import {
  staffTrBookEntryApi,
  type StaffTRBookEntryRecord,
} from '../../services/staffTrBookService';

/*
 * This function is used to define the TRBookEntryListPage type.
*/
export default function TRBookEntryListPage() {
  return (
    <MasterCrudList<StaffTRBookEntryRecord>
      icon={<BookMarked size={18} />}
      title="TR Book Register"
      entityLabel="TR book"
      basePath="/masters/tr-book-entries"
      addPath="/masters/tr-book-entries/new"
      addLabel="Register TR Book"
      filters={[
        { key: 'bookSeries', label: 'Book Series', type: 'text', placeholder: 'Search book series' },
      ]}
      load={({ page, pageSize, filters }) =>
        staffTrBookEntryApi.list({
          page,
          pageSize,
          bookSeries: filters.bookSeries || undefined,
        })
      }
      columns={[
        {
          header: 'Book Series',
          render: (row) => <MasterStack title={row.bookSeries} sub={`Book No ${row.bookNo}`} />,
        },
        { header: 'Book No', className: 'is-center', render: (row) => row.bookNo },
        { header: 'Receipt From', className: 'is-center', render: (row) => row.fromNo },
        { header: 'Receipt To', className: 'is-center', render: (row) => row.toNo },
        {
          header: 'Leaves',
          className: 'is-center',
          render: (row) => row.toNo - row.fromNo + 1,
        },
        {
          header: 'Issue',
          render: (row) =>
            row.isIssued ? (
              <span className="mc-badge is-warning">Issued</span>
            ) : (
              <span className="mc-badge is-success">Available</span>
            ),
        },
      ]}
      idOf={(row) => row.entryId}
      nameOf={(row) => `${row.bookSeries} / Book ${row.bookNo}`}
      statusOf={(row) => row.status ?? ''}
      remove={staffTrBookEntryApi.remove}
      canDelete={(row) => !row.isIssued}
    />
  );
}
