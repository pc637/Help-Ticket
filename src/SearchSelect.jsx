import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

const menuHeight = 270;

// The one dropdown used across the app: click to see every option, type to filter them.
// Options are strings or { value, label }. With `allowNew`, typed text that is not in the list is kept.
export function SearchSelect({ options, value, onChange, label, id, className = '', placeholder = 'Select', required = false, allowNew = '' }) {
  const items = options.map((option) => (typeof option === 'string' ? { value: option, label: option } : option));
  const selected = items.find((item) => item.value === value);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(null);
  const [active, setActive] = useState(-1);
  const [place, setPlace] = useState(null);
  const controlRef = useRef(null);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const listId = useId();
  const shownText = query ?? (allowNew ? value : selected?.label ?? value);
  // Until the user types, every option is listed so a choice can be changed easily.
  const search = (query ?? '').trim().toLowerCase();
  const matches = search ? items.filter((item) => item.label.toLowerCase().includes(search)) : items;
  const isNew = allowNew && search && !items.some((item) => item.label.toLowerCase() === search);

  // The menu is placed on the screen itself, so tables and panels cannot cut it off.
  useLayoutEffect(() => {
    if (!open) return undefined;
    const update = () => {
      const box = controlRef.current.getBoundingClientRect();
      const width = Math.min(Math.max(box.width, 190), window.innerWidth - 16);
      const below = window.innerHeight - box.bottom - 12;
      const above = box.top - 12;
      const up = below < Math.min(menuHeight, 200) && above > below;
      setPlace({
        width,
        left: Math.max(8, Math.min(box.left, window.innerWidth - width - 8)),
        maxHeight: Math.max(90, Math.min(menuHeight, up ? above : below)),
        ...(up ? { bottom: window.innerHeight - box.top + 4 } : { top: box.bottom + 4 })
      });
    };
    update();
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
    };
  }, [open]);
  useEffect(() => {
    if (open && active >= 0) listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  const show = () => {
    if (open) return;
    setActive(items.findIndex((item) => item.value === value));
    setOpen(true);
    // Empty the box so typing starts a new filter; the current choice stays visible as the placeholder.
    if (allowNew) requestAnimationFrame(() => inputRef.current?.select());
    else setQuery('');
  };
  const close = () => {
    setOpen(false);
    setQuery(null);
  };
  const choose = (item) => {
    close();
    if (item.value !== value) onChange(item.value);
  };
  const type = (event) => {
    let text = event.target.value;
    // Typing while the list is closed also starts a new filter instead of adding to the current choice.
    if (!open && !allowNew && text.startsWith(shownText)) text = text.slice(shownText.length);
    setQuery(text);
    setOpen(true);
    setActive(allowNew || !text.trim() ? -1 : 0);
    if (allowNew) onChange(text);
  };
  const onKeyDown = (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) return show();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((current) => Math.max(0, Math.min(matches.length - 1, current + step)));
    } else if (event.key === 'Enter' && open) {
      event.preventDefault();
      if (matches[active]) choose(matches[active]);
      else if (allowNew) close();
    } else if (event.key === 'Escape' && open) {
      // Close only the list, not the window it is in.
      event.preventDefault();
      event.stopPropagation();
      close();
    }
  };

  return (
    <span className={`search-select ${className}`} ref={controlRef}>
      <input id={id} ref={inputRef} type="text" role="combobox" autoComplete="off" spellCheck="false" required={required}
        aria-label={label} aria-expanded={open} aria-controls={open ? listId : undefined} aria-autocomplete="list"
        aria-activedescendant={open && matches[active] ? `${listId}-${active}` : undefined}
        placeholder={open && selected ? selected.label : placeholder} value={shownText}
        onFocus={(event) => event.target.select()} onClick={show} onChange={type} onKeyDown={onKeyDown} onBlur={close} />
      <button type="button" tabIndex={-1} aria-label={`Show ${label} options`} onMouseDown={(event) => event.preventDefault()}
        onClick={() => { inputRef.current.focus(); if (open) close(); else show(); }}><ChevronDown size={15} /></button>
      {open && place && (
        // preventDefault keeps the cursor in the box and stops a surrounding label from reopening the list.
        <span className="search-select-menu" style={place} onMouseDown={(event) => event.preventDefault()} onClick={(event) => event.preventDefault()}>
          <ul id={listId} role="listbox" aria-label={label} ref={listRef}>
            {matches.map((item, index) => (
              <li key={item.value} id={`${listId}-${index}`} role="option" aria-selected={item.value === value}
                className={index === active ? 'active' : ''} onMouseMove={() => setActive(index)} onClick={() => choose(item)}>
                <span>{item.label}</span>{item.value === value && <Check size={14} />}
              </li>
            ))}
          </ul>
          {isNew ? <em>“{query.trim()}” {allowNew}</em>
            : !matches.length && <em>{search ? 'No match found' : 'No options yet'}</em>}
        </span>
      )}
    </span>
  );
}
