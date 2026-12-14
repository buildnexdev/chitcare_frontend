/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the multi select dropdown for the components ui.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, X } from 'lucide-react';

const MENU_MAX_HEIGHT = 320;

/*
 * This function is used to define the MultiSelectOption type.
*/
export type MultiSelectOption = {
  value: string;
  label: string;
};

/*
 * This function is used to define the MultiSelectDropdownProps type.
*/
type MultiSelectDropdownProps = {
  options: MultiSelectOption[];
  value: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
};

/*
 * This function is used to define the MultiSelectDropdown type.
*/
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
  const menuRef = useRef<HTMLDivElement>(null);
  const [menuStyle, setMenuStyle] = useState<CSSProperties | null>(null);

  useEffect(() => {
    const onDocClick = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!rootRef.current?.contains(target) && !menuRef.current?.contains(target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useLayoutEffect(() => {
    if (!open) {
      setMenuStyle(null);
      return;
    }
    const place = () => {
      const rect = rootRef.current?.getBoundingClientRect();
      if (!rect) return;
      const gap = 4;
      const spaceBelow = window.innerHeight - rect.bottom - gap - 8;
      const spaceAbove = rect.top - gap - 8;
      const openUp = spaceBelow < Math.min(MENU_MAX_HEIGHT, 220) && spaceAbove > spaceBelow;
      const maxHeight = Math.max(160, Math.min(MENU_MAX_HEIGHT, openUp ? spaceAbove : spaceBelow));
      setMenuStyle({
        position: 'fixed',
        left: rect.left,
        width: rect.width,
        maxHeight,
        ...(openUp
          ? { bottom: window.innerHeight - rect.top + gap }
          : { top: rect.bottom + gap }),
      });
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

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

      {open && menuStyle
        ? createPortal(
        <div
          ref={menuRef}
          className="ui-multi-select-menu is-floating"
          style={menuStyle}
          role="listbox"
          aria-multiselectable="true"
        >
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
        </div>,
            document.body
          )
        : null}
    </div>
  );
}
