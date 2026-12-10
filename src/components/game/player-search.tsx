"use client";

import { useEffect, useId, useRef, useState } from "react";

import { searchPlayers, type PlayerOption } from "@/app/(app)/play/[gameNumber]/actions";

type Props = {
  guessedIds: Set<number>;
  disabled?: boolean;
  onSelect: (player: PlayerOption) => void;
};

export function PlayerSearch({ guessedIds, disabled, onSelect }: Props) {
  const listId = useId();
  const [query, setQuery] = useState("");
  const [options, setOptions] = useState<PlayerOption[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const requestRef = useRef(0);

  useEffect(() => {
    const q = query.trim();
    const id = ++requestRef.current;
    if (q.length < 2) return; // list is hidden below 2 chars, so stale options are never shown
    const t = setTimeout(async () => {
      const res = await searchPlayers(q);
      if (id !== requestRef.current) return; // stale response
      setOptions(res);
      setActive(res.findIndex((p) => !guessedIds.has(p.id)));
    }, 150);
    return () => clearTimeout(t);
  }, [query, guessedIds]);

  function choose(p: PlayerOption) {
    if (guessedIds.has(p.id)) return;
    onSelect(p);
    setQuery("");
    setOptions([]);
    setOpen(false);
  }

  function move(dir: 1 | -1) {
    if (options.length === 0) return;
    let i = active;
    for (let n = 0; n < options.length; n++) {
      i = (i + dir + options.length) % options.length;
      if (!guessedIds.has(options[i].id)) {
        setActive(i);
        return;
      }
    }
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      move(1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      move(-1);
    } else if (e.key === "Enter" && open && options[active]) {
      e.preventDefault();
      choose(options[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  const showList = open && query.trim().length >= 2;

  return (
    <div className="relative">
      <label htmlFor={`${listId}-input`} className="tas-arcade mb-2 block text-xs">
        Step up to the plate
      </label>
      <input
        id={`${listId}-input`}
        className="tas-input"
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
        autoComplete="off"
        placeholder="Search any MLB player…"
        value={query}
        disabled={disabled}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      />
      {showList && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Players"
          className="absolute left-0 right-0 z-20 mt-1 max-h-72 overflow-auto border-2 border-line-strong bg-field-raised"
          style={{ boxShadow: "var(--shadow-pixel)" }}
        >
          {options.length === 0 && <li className="tas-muted px-4 py-3 text-sm">No players found</li>}
          {options.map((p, i) => {
            const guessed = guessedIds.has(p.id);
            return (
              <li
                key={p.id}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                aria-disabled={guessed}
                // mousedown (not click) so the input's blur doesn't close the list first
                onMouseDown={(e) => {
                  e.preventDefault();
                  choose(p);
                }}
                className={`flex items-center justify-between gap-3 px-4 py-3 ${
                  guessed ? "cursor-not-allowed opacity-40" : "cursor-pointer"
                } ${i === active ? "bg-field-sunken" : ""}`}
              >
                <span className="truncate font-semibold">{p.name}</span>
                <span className="tas-muted shrink-0 text-sm">
                  {guessed ? "Guessed" : [p.team, p.position].filter(Boolean).join(" · ")}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
