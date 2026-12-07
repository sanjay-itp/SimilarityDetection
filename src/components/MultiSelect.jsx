import { useEffect, useId, useRef, useState } from "react";

/**
 * Dropdown with checkboxes for picking several values.
 * options: [{ value, label, hint? }], value: array of selected values.
 * The list opens inline below the button, so it also works inside a scrolling popup.
 */
export default function MultiSelect({ id, options, value, onChange, placeholder = "Select…", emptyText = "Nothing to choose from." }) {
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (root.current && !root.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener("click", onDown);
    root.current?.addEventListener("keydown", onKey);
    const el = root.current;
    return () => {
      document.removeEventListener("click", onDown);
      el?.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const toggle = (v) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  const selected = options.filter((o) => value.includes(o.value));
  const summary = selected.length === 0
    ? placeholder
    : selected.length <= 2
      ? selected.map((o) => o.label).join(", ")
      : `${selected.length} selected`;

  return (
    <div className={`multiselect${open ? " is-open" : ""}`} ref={root}>
      <button
        id={id}
        type="button"
        className="input multiselect__button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((o) => !o)}
      >
        <span className={selected.length ? "" : "muted"}>{summary}</span>
        <span className="multiselect__caret" aria-hidden="true">▾</span>
      </button>
      {open && (
        <div className="multiselect__list" id={listId} role="listbox" aria-multiselectable="true">
          {options.length === 0 ? (
            <p className="help">{emptyText}</p>
          ) : (
            <>
              <div className="multiselect__tools">
                <button type="button" className="link-btn" onClick={() => onChange(options.map((o) => o.value))}>Select all</button>
                <button type="button" className="link-btn" onClick={() => onChange([])}>Clear</button>
              </div>
              {options.map((o) => (
                <label className="check" key={o.value}>
                  <input type="checkbox" checked={value.includes(o.value)} onChange={() => toggle(o.value)} />
                  <span>
                    {o.label}
                    {o.hint && <span className="muted"> {o.hint}</span>}
                  </span>
                </label>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}
