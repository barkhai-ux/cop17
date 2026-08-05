"use client";

import { useId } from "react";
import { useEdit } from "./edit-context";

/**
 * Editing widgets that look like nothing at all until the admin is signed in.
 * With editing off they render the plain value, so the public site carries no
 * extra markup.
 */

// The dotted underline is the only hint that a line can be typed into, so it
// stays on rather than waiting for a hover the editor may never try.
const editableClass =
  "cursor-text rounded-sm px-0.5 outline-none ring-cop-cyan/40 border-b border-dashed border-cop-line/50 hover:bg-cop-cyan/10 hover:border-cop-cyan/70 focus:bg-cop-cyan/15 focus:border-transparent focus:ring-2";

export function EditableText({
  value,
  onSave,
  placeholder = "Add text",
  multiline = false,
  className = "",
}: {
  value: string | null | undefined;
  onSave: (next: string) => void;
  placeholder?: string;
  multiline?: boolean;
  className?: string;
}) {
  const { enabled } = useEdit();
  const text = value ?? "";

  if (!enabled) return <span className={className}>{text}</span>;

  return (
    <span
      key={text}
      contentEditable
      suppressContentEditableWarning
      role="textbox"
      tabIndex={0}
      data-placeholder={placeholder}
      onBlur={(event) => {
        const next = (event.currentTarget.textContent ?? "").trim();
        if (next !== text) onSave(next);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.currentTarget.textContent = text;
          event.currentTarget.blur();
        }
        if (event.key === "Enter" && !multiline) {
          event.preventDefault();
          event.currentTarget.blur();
        }
      }}
      className={`${editableClass} empty:before:text-cop-muted/60 empty:before:content-[attr(data-placeholder)] ${className}`}
    >
      {text}
    </span>
  );
}

/**
 * Pick an existing value or type a new one. Typing something the list does not
 * hold calls `onCreate`, which is what adds a room or a time block without
 * leaving the page.
 */
export function EditableCombo({
  value,
  valueLabel,
  options,
  onSave,
  onCreate,
  placeholder,
  className = "",
  children,
}: {
  value: string | null | undefined;
  /** What the reader sees today — the room's name, not its id. */
  valueLabel: string;
  options: { value: string; label: string }[];
  onSave: (next: string | null) => void;
  /** Turns free text into a new row, returning the value to store. */
  onCreate?: (text: string) => Promise<string | undefined>;
  placeholder?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const { enabled } = useEdit();
  const listId = useId();

  if (!enabled) return <>{children}</>;

  const current = value ? valueLabel : "";

  return (
    <>
      <input
        key={current}
        list={listId}
        defaultValue={current}
        placeholder={placeholder ?? "Type or pick…"}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
          if (event.key === "Escape") {
            event.currentTarget.value = current;
            event.currentTarget.blur();
          }
        }}
        onBlur={async (event) => {
          const text = event.currentTarget.value.trim();
          if (text === current) return;
          if (!text) {
            onSave(null);
            return;
          }
          const match = options.find(
            (option) =>
              option.label.toLowerCase() === text.toLowerCase() ||
              option.value === text,
          );
          if (match) {
            onSave(match.value);
            return;
          }
          const created = onCreate ? await onCreate(text) : text;
          if (created) onSave(created);
        }}
        className={`w-full ${editableClass} bg-transparent ${className}`}
      />
      <datalist id={listId}>
        {options.map((option) => (
          <option key={option.value} value={option.label} />
        ))}
      </datalist>
    </>
  );
}

/**
 * A list of strings. Clearing an item's text removes it; the trailing "add"
 * slot appends. No buttons beyond a single "+" per list.
 */
export function EditableStrings({
  items,
  onSave,
  render,
  addLabel = "Add item",
}: {
  items: string[];
  onSave: (next: string[]) => void;
  /** Wraps one item, so each list keeps its own look. */
  render: (child: React.ReactNode, index: number) => React.ReactNode;
  addLabel?: string;
}) {
  const { enabled } = useEdit();

  const replace = (index: number, text: string) => {
    const next = [...items];
    if (text === "") next.splice(index, 1);
    else next[index] = text;
    onSave(next);
  };

  return (
    <>
      {items.map((item, index) =>
        render(
          <EditableText
            key={index}
            value={item}
            placeholder="Clear this line to delete it"
            multiline
            onSave={(text) => replace(index, text)}
          />,
          index,
        ),
      )}
      {enabled &&
        render(
          <EditableText
            key={`add-${items.length}`}
            value=""
            placeholder={`+ ${addLabel}`}
            multiline
            onSave={(text) => {
              if (text) onSave([...items, text]);
            }}
          />,
          items.length,
        )}
    </>
  );
}
