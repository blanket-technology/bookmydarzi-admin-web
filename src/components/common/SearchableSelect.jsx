import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Search, X } from "lucide-react";

/**
 * SearchableSelect - a type-to-filter dropdown for a list that can grow
 * large (tailor/bridge-employee rosters). A plain native <select> renders
 * every option unfiltered and has no way to find one by typing a name,
 * which is fine at a few dozen entries but becomes unusable well before
 * the platform's stated scale target (CLAUDE.md: "1,000,000+ users").
 *
 * Props:
 *   value        {string}   currently selected option's `value`
 *   onChange     {(value) => void}
 *   options      {{ value: string, label: string, disabled?: boolean }[]}
 *   placeholder  {string}   shown when nothing is selected
 *   onOpen       {() => void} optional - called the first time the
 *                dropdown opens, for the existing lazy-load-on-focus
 *                pattern (loadTailors/loadBridgeEmployees)
 *   loading      {boolean}  shows a loading hint in the empty state
 *   disabled     {boolean}
 */
export default function SearchableSelect({
  value,
  onChange,
  options,
  placeholder = "Select…",
  onOpen,
  loading = false,
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef(null);
  const inputRef = useRef(null);

  const selected = options.find((o) => o.value === value);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, query]);

  useEffect(() => {
    if (!open) return;
    const onClickOutside = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClickOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const handleOpen = () => {
    if (disabled) return;
    if (!open) onOpen?.();
    setOpen(true);
    setQuery("");
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={handleOpen}
        disabled={disabled}
        className="w-full flex items-center justify-between gap-2 border border-gray-200 rounded-xl px-3 py-2 text-sm text-left outline-none focus:ring-2 focus:ring-teal-400 bg-gray-50 focus:bg-white transition-colors disabled:opacity-50"
      >
        <span className={selected ? "text-gray-800" : "text-gray-400"}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown size={14} className="shrink-0 text-gray-400" />
      </button>

      {open && (
        <div className="absolute z-20 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden">
          <div className="flex items-center gap-1.5 px-2.5 py-2 border-b border-gray-100">
            <Search size={13} className="text-gray-400 shrink-0" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Type to filter…"
              className="flex-1 text-sm outline-none bg-transparent"
            />
            {query && (
              <button type="button" onClick={() => setQuery("")} className="text-gray-300 hover:text-gray-500">
                <X size={13} />
              </button>
            )}
          </div>
          <div className="max-h-56 overflow-y-auto">
            {loading ? (
              <p className="px-3 py-3 text-xs text-gray-400">Loading…</p>
            ) : filtered.length === 0 ? (
              <p className="px-3 py-3 text-xs text-gray-400">No matches.</p>
            ) : (
              filtered.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  disabled={o.disabled}
                  onClick={() => {
                    onChange(o.value);
                    setOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 text-sm transition-colors ${
                    o.value === value ? "bg-teal-50 text-teal-800 font-semibold" : "text-gray-700 hover:bg-gray-50"
                  } ${o.disabled ? "opacity-40 cursor-not-allowed" : ""}`}
                >
                  {o.label}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
