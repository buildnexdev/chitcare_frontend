/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the image attachments for the support.
 */
import { ImagePlus, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ClipboardEvent } from 'react';
import { showNotification } from '../../components/ui';
import { SecurityModal } from '../userAccess/securityShared';

export const MAX_IMAGES = 5;
export const MAX_IMAGE_MB = 5;
const ALLOWED = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

/** Merge new files into the current list, keeping only valid images within the limits. */
export const addImages = (current: File[], incoming: File[]): File[] => {
  const next = [...current];
  for (const file of incoming) {
    if (!ALLOWED.includes(file.type)) {
      showNotification('Attachment', `${file.name || 'File'} is not an image (PNG, JPG, WEBP or GIF).`, 'warning');
      continue;
    }
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
      showNotification('Attachment', `${file.name || 'Image'} is larger than ${MAX_IMAGE_MB} MB.`, 'warning');
      continue;
    }
    if (next.length >= MAX_IMAGES) {
      showNotification('Attachment', `You can attach up to ${MAX_IMAGES} images.`, 'warning');
      break;
    }
    next.push(file);
  }
  return next;
};

/** Pull pasted screenshots out of a clipboard event. */
export const imagesFromPaste = (event: ClipboardEvent): File[] =>
  Array.from(event.clipboardData?.files ?? []).filter((file) => file.type.startsWith('image/'));

/*
 * This function is used to define the Props type.
*/
type Props = {
  files: File[];
  onChange: (files: File[]) => void;
  disabled?: boolean;
};

/*
 * This function is used to define the ImageAttachments type.
*/
export default function ImageAttachments({ files, onChange, disabled }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [viewing, setViewing] = useState<number | null>(null);
  const previews = useMemo(() => files.map((file) => URL.createObjectURL(file)), [files]);

  useEffect(() => () => previews.forEach((url) => URL.revokeObjectURL(url)), [previews]);

  return (
    <div className="tk-attach">
      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        multiple
        hidden
        onChange={(event) => {
          onChange(addImages(files, Array.from(event.target.files ?? [])));
          event.target.value = '';
        }}
      />
      <button
        type="button"
        className="btn btn-light rpt-btn"
        disabled={disabled || files.length >= MAX_IMAGES}
        onClick={() => input.current?.click()}
      >
        <ImagePlus size={15} />
        Attach images
      </button>
      <span className="tk-attach-hint">
        Up to {MAX_IMAGES} images, {MAX_IMAGE_MB} MB each. You can also paste a screenshot.
      </span>
      {files.length > 0 ? (
        <ul className="tk-attach-list">
          {files.map((file, index) => (
            <li key={`${file.name}-${index}`}>
              <button type="button" className="tk-attach-open" title="Click to preview" onClick={() => setViewing(index)}>
                <img src={previews[index]} alt={file.name} />
              </button>
              <span className="tk-attach-name" title={file.name}>{file.name || 'Pasted image'}</span>
              <button
                type="button"
                className="tk-attach-remove"
                aria-label={`Remove ${file.name}`}
                onClick={() => onChange(files.filter((_, i) => i !== index))}
              >
                <X size={12} />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {viewing !== null && files[viewing] ? (
        <SecurityModal title={files[viewing].name || 'Image preview'} size="lg" onClose={() => setViewing(null)}>
          <div className="tk-preview">
            <img src={previews[viewing]} alt={files[viewing].name} />
          </div>
        </SecurityModal>
      ) : null}
    </div>
  );
}
