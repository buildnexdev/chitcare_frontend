/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the attachment gallery for the support.
 */
import { useState } from 'react';
import { resolveUploadUrl } from '../../services/groupSubscriberService';
import type { TicketAttachment } from '../../services/supportService';
import { SecurityModal } from '../userAccess/securityShared';

/*
 * This function is used to define the AttachmentGallery type.
*/
export default function AttachmentGallery({ items }: { items: TicketAttachment[] }) {
  const [open, setOpen] = useState<TicketAttachment | null>(null);
  if (items.length === 0) return null;

  return (
    <>
      <ul className="tk-gallery">
        {items.map((item) => (
          <li key={item.attachmentID}>
            <button type="button" title={item.fileName} onClick={() => setOpen(item)}>
              <img src={resolveUploadUrl(item.filePath) ?? ''} alt={item.fileName} loading="lazy" />
            </button>
          </li>
        ))}
      </ul>
      {open ? (
        <SecurityModal title={open.fileName} size="lg" onClose={() => setOpen(null)}>
          <div className="tk-preview">
            <img src={resolveUploadUrl(open.filePath) ?? ''} alt={open.fileName} />
          </div>
          <div className="sec-form-actions">
            <a className="btn btn-light rpt-btn" href={resolveUploadUrl(open.filePath) ?? '#'} target="_blank" rel="noreferrer">
              Open original
            </a>
          </div>
        </SecurityModal>
      ) : null}
    </>
  );
}
