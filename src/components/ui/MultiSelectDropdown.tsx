import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, X } from 'lucide-react';

export type MultiSelectOption = {
  value: string;
  label: string;
};

type MultiSelectDropdownProps = {
  options: MultiSelectOption[];
  value: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
};

export default function MultiSelectDropdown({
  options,
  value,
  onChange,
  placeholder = 'Select…',
  disabled = false,
  className = '',
}: MultiSelectDropdownProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const selected = useMemo(
    () => options.filter((option) => value.includes(option.value)),
    [options, value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((option) => option.label.toLowerCase().includes(q));
  }, [options, query]);

  const toggle = (optionValue: string) => {
    if (value.includes(optionValue)) {
      onChange(value.filter((item) => item !== optionValue));
      return;
    }
    onChange([...value, optionValue]);
  };

  return (
    <div
      className={`ui-multi-select ${open ? 'is-open' : ''} ${className}`.trim()}
      ref={rootRef}
    >
      <button
        type="button"
        className="ui-multi-select-trigger"
        disabled={disabled}
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className="ui-multi-select-value">
          {selected.length === 0 ? (
            <span className="ui-multi-select-placeholder">{placeholder}</span>
          ) : (
            selected.map((item) => (
              <span key={item.value} className="ui-multi-select-chip">
                {item.label}
                <span
                  role="button"
                  tabIndex={0}
                  className="ui-multi-select-chip-remove"
                  onClick={(event) => {
                    event.stopPropagation();
                    toggle(item.value);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      event.stopPropagation();
                      toggle(item.value);
                    }
                  }}
                  aria-label={`Remove ${item.label}`}
                >
                  <X size={12} />
                </span>
              </span>
            ))
          )}
        </span>
        <ChevronDown size={16} className="ui-multi-select-caret" />
      </button>

      {open ? (
        <div className="ui-multi-select-menu" role="listbox" aria-multiselectable="true">
          <div className="ui-multi-select-search">
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search…"
              autoFocus
            />
          </div>
          <div className="ui-multi-select-options">
            {filtered.length === 0 ? (
              <div className="ui-multi-select-empty">No options found</div>
            ) : (
              filtered.map((option) => {
                const checked = value.includes(option.value);
                return (
                  <label
                    key={option.value}
                    className={`ui-multi-select-option${checked ? ' is-checked' : ''}`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggle(option.value)}
                    />
                    <span>{option.label}</span>
                  </label>
                );
              })
            )}
          </div>
          {value.length > 0 ? (
            <div className="ui-multi-select-footer">
              <button type="button" onClick={() => onChange([])}>
                Clear all
              </button>
              <button type="button" onClick={() => setOpen(false)}>
                Done
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
