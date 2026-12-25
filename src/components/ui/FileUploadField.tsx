/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 23/12/2026
 * @description Shared upload control with upload, remove, and preview actions.
 */
import { Eye, FileUp, Trash2 } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import '../../styles/file-upload.css';

export type FileUploadFieldProps = {
  id?: string;
  accept?: string;
  disabled?: boolean;
  readOnly?: boolean;
  file: File | null;
  existingFileName?: string | null;
  existingUrl?: string | null;
  existingRemoved?: boolean;
  emptyLabel?: string;
  hint?: string;
  onFileChange: (file: File | null) => void;
  onRemoveExisting?: () => void;
};

const isImageSource = (file: File | null, fileName?: string | null, url?: string | null) => {
  if (file?.type?.startsWith('image/')) return true;
  if (url?.startsWith('data:image/')) return true;
  const name = (file?.name || fileName || url || '').toLowerCase();
  return /\.(png|jpe?g|jfif|webp|gif|bmp|svg)(\?|$)/i.test(name);
};

const isPdfSource = (file: File | null, fileName?: string | null, url?: string | null) => {
  if (file?.type === 'application/pdf') return true;
  const name = (file?.name || fileName || url || '').toLowerCase();
  return name.includes('.pdf');
};

const isTextSource = (file: File | null, fileName?: string | null) => {
  if (file?.type.startsWith('text/') || file?.type === 'application/json') return true;
  const name = (file?.name || fileName || '').toLowerCase();
  return /\.(txt|csv|json|log)$/i.test(name);
};

export default function FileUploadField({
  id,
  accept,
  disabled = false,
  readOnly = false,
  file,
  existingFileName,
  existingUrl,
  existingRemoved = false,
  emptyLabel = 'No file chosen',
  hint,
  onFileChange,
  onRemoveExisting,
}: FileUploadFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [textPreview, setTextPreview] = useState<string | null>(null);
  const locked = disabled || readOnly;

  const selectedUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);

  useEffect(() => {
    return () => {
      if (selectedUrl) URL.revokeObjectURL(selectedUrl);
    };
  }, [selectedUrl]);

  useEffect(() => {
    setPreviewOpen(false);
    setTextPreview(null);
  }, [file, existingUrl, existingRemoved]);

  const showExisting = !file && !existingRemoved && Boolean(existingFileName || existingUrl);
  const previewUrl = selectedUrl || (showExisting ? existingUrl ?? null : null);
  const displayName = file?.name || (showExisting ? existingFileName || 'Uploaded file' : emptyLabel);
  const canPreview = Boolean(file || (showExisting && existingUrl));
  const canRemove = !locked && Boolean(file || showExisting);
  const showAsImage = isImageSource(file, showExisting ? existingFileName : null, previewUrl);
  const showAsPdf = !showAsImage && isPdfSource(file, showExisting ? existingFileName : null, previewUrl);
  const showAsText = !showAsImage && !showAsPdf && isTextSource(file, showExisting ? existingFileName : null);

  const openPicker = () => {
    if (locked) return;
    inputRef.current?.click();
  };

  const handleRemove = () => {
    if (locked) return;
    if (file) {
      onFileChange(null);
      if (inputRef.current) inputRef.current.value = '';
      return;
    }
    if (showExisting) onRemoveExisting?.();
    if (inputRef.current) inputRef.current.value = '';
  };

  const handlePreview = async () => {
    if (!canPreview) return;
    if (previewOpen) {
      setPreviewOpen(false);
      return;
    }
    if (showAsText) {
      try {
        if (file) {
          setTextPreview((await file.slice(0, 12000).text()) || 'This file is empty.');
        } else if (previewUrl) {
          const response = await fetch(previewUrl);
          const text = await response.text();
          setTextPreview(text.slice(0, 12000) || 'This file is empty.');
        }
      } catch {
        setTextPreview('Preview is not available for this file.');
      }
    }
    setPreviewOpen(true);
  };

  return (
    <div className={`cc-upload${locked ? ' is-locked' : ''}`}>
      <div className="cc-upload-row">
        <button
          type="button"
          className="cc-upload-name"
          onClick={openPicker}
          disabled={locked}
          title={displayName}
        >
          <FileUp size={14} aria-hidden="true" />
          <span>{displayName}</span>
        </button>
        {!readOnly ? (
          <button type="button" className="cc-upload-btn" onClick={openPicker} disabled={disabled}>
            Upload
          </button>
        ) : null}
        <button
          type="button"
          className="cc-upload-btn"
          onClick={() => void handlePreview()}
          disabled={!canPreview}
        >
          <Eye size={13} aria-hidden="true" />
          {previewOpen ? 'Hide' : 'Preview'}
        </button>
        {!readOnly ? (
          <button
            type="button"
            className="cc-upload-btn is-danger"
            onClick={handleRemove}
            disabled={!canRemove}
          >
            <Trash2 size={13} aria-hidden="true" />
            Remove
          </button>
        ) : null}
      </div>
      {hint ? <span className="cc-upload-hint">{hint}</span> : null}
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={accept}
        hidden
        disabled={locked}
        onChange={(event) => {
          onFileChange(event.target.files?.[0] ?? null);
          event.target.value = '';
        }}
      />
      {previewOpen && (previewUrl || textPreview) ? (
        <div className="cc-upload-preview">
          <div className="cc-upload-preview-title">{displayName}</div>
          {showAsImage && previewUrl ? (
            <img src={previewUrl} alt={displayName} />
          ) : showAsPdf && previewUrl ? (
            <iframe title={`Preview ${displayName}`} src={previewUrl} />
          ) : showAsText ? (
            <pre>{textPreview}</pre>
          ) : (
            <span className="cc-upload-hint">
              Preview is limited for this file type.
              {previewUrl ? (
                <>
                  {' '}
                  <a href={previewUrl} target="_blank" rel="noreferrer">
                    Open file
                  </a>
                </>
              ) : null}
            </span>
          )}
        </div>
      ) : null}
    </div>
  );
}
