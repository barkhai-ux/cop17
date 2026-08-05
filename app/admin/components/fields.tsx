"use client";

import { useState } from "react";
import type { FieldSpec } from "@/lib/admin/spec";

export type Options = Record<string, { value: string; label: string }[]>;

const inputClass =
  "w-full rounded-lg border border-cop-line/40 bg-cop-deep px-3 py-2 text-sm focus:border-cop-cyan focus:outline-none";

function Label({ spec }: { spec: FieldSpec }) {
  return (
    <span className="text-[11px] font-semibold tracking-wide text-cop-muted uppercase">
      {spec.label}
    </span>
  );
}

function Help({ spec }: { spec: FieldSpec }) {
  if (!spec.help) return null;
  return <span className="mt-1 block text-[11px] text-cop-muted">{spec.help}</span>;
}

/** JSON that stays editable while it is temporarily unparseable. */
function JsonInput({
  value,
  onChange,
}: {
  value: unknown;
  onChange: (value: unknown) => void;
}) {
  const serialized = value === undefined ? "" : JSON.stringify(value, null, 2);
  const [text, setText] = useState(serialized);
  const [lastSerialized, setLastSerialized] = useState(serialized);
  const [error, setError] = useState<string | null>(null);

  // Re-sync when the document is swapped out from under the form.
  if (lastSerialized !== serialized) {
    setLastSerialized(serialized);
    setText(serialized);
    setError(null);
  }

  return (
    <>
      <textarea
        value={text}
        rows={Math.min(20, Math.max(4, text.split("\n").length + 1))}
        spellCheck={false}
        onChange={(event) => {
          const next = event.target.value;
          setText(next);
          if (next.trim() === "") {
            setError(null);
            onChange(undefined);
            return;
          }
          try {
            onChange(JSON.parse(next));
            setError(null);
          } catch (cause) {
            setError(cause instanceof Error ? cause.message : String(cause));
          }
        }}
        className={`${inputClass} font-mono text-xs`}
      />
      {error && (
        <span className="mt-1 block text-[11px] text-[#f0a99f]">{error}</span>
      )}
    </>
  );
}

function StringListInput({
  value,
  onChange,
}: {
  value: unknown;
  onChange: (value: unknown) => void;
}) {
  const items = Array.isArray(value) ? (value as string[]) : [];

  const write = (next: string[]) =>
    onChange(next.length > 0 ? next : undefined);

  return (
    <div className="space-y-1.5">
      {items.map((item, index) => (
        <div key={index} className="flex gap-1.5">
          <textarea
            value={item}
            rows={Math.min(6, Math.max(1, Math.ceil(item.length / 90)))}
            onChange={(event) => {
              const next = [...items];
              next[index] = event.target.value;
              write(next);
            }}
            className={inputClass}
          />
          <button
            type="button"
            onClick={() => write(items.filter((_, i) => i !== index))}
            aria-label={`Remove item ${index + 1}`}
            className="shrink-0 rounded-lg border border-cop-line/40 px-2 text-xs text-cop-muted hover:text-[#f0a99f]"
          >
            ✕
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => write([...items, ""])}
        className="rounded-full border border-cop-line/40 px-3 py-1 text-xs font-semibold text-cop-cyan hover:bg-cop-panel/60"
      >
        + Add
      </button>
    </div>
  );
}

function ObjectListInput({
  spec,
  value,
  onChange,
  options,
}: {
  spec: FieldSpec;
  value: unknown;
  onChange: (value: unknown) => void;
  options: Options;
}) {
  const items = Array.isArray(value)
    ? (value as Record<string, unknown>[])
    : [];
  const write = (next: Record<string, unknown>[]) =>
    onChange(next.length > 0 ? next : undefined);

  const move = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    write(next);
  };

  return (
    <div className="space-y-2">
      {items.map((item, index) => (
        <div
          key={index}
          className="rounded-xl border border-cop-line/30 bg-cop-panel/40 p-3"
        >
          <div className="mb-2 flex items-center gap-2">
            <span className="text-[11px] font-bold text-cop-muted">
              #{index + 1}
            </span>
            <div className="ml-auto flex gap-1">
              <button
                type="button"
                onClick={() => move(index, -1)}
                aria-label="Move up"
                className="rounded border border-cop-line/40 px-1.5 text-xs text-cop-muted hover:text-cop-ink"
              >
                ↑
              </button>
              <button
                type="button"
                onClick={() => move(index, 1)}
                aria-label="Move down"
                className="rounded border border-cop-line/40 px-1.5 text-xs text-cop-muted hover:text-cop-ink"
              >
                ↓
              </button>
              <button
                type="button"
                onClick={() => write(items.filter((_, i) => i !== index))}
                aria-label="Remove"
                className="rounded border border-cop-line/40 px-1.5 text-xs text-cop-muted hover:text-[#f0a99f]"
              >
                ✕
              </button>
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            {(spec.item ?? []).map((sub) => (
              <div key={sub.name} className={sub.wide ? "sm:col-span-2" : ""}>
                <Field
                  spec={sub}
                  value={item[sub.name]}
                  options={options}
                  onChange={(next) => {
                    const copy = [...items];
                    const updated = { ...item };
                    if (next === undefined) delete updated[sub.name];
                    else updated[sub.name] = next;
                    copy[index] = updated;
                    write(copy);
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      ))}

      <button
        type="button"
        onClick={() => write([...items, {}])}
        className="rounded-full border border-cop-line/40 px-3 py-1 text-xs font-semibold text-cop-cyan hover:bg-cop-panel/60"
      >
        + Add
      </button>
    </div>
  );
}

/** One field of a document. `undefined` means "leave the key out". */
export function Field({
  spec,
  value,
  onChange,
  options,
}: {
  spec: FieldSpec;
  value: unknown;
  onChange: (value: unknown) => void;
  options: Options;
}) {
  if (spec.type === "boolean") {
    return (
      <label className="flex items-center gap-2 py-1.5">
        <input
          type="checkbox"
          checked={value === true}
          onChange={(event) =>
            onChange(event.target.checked ? true : undefined)
          }
          className="size-4 accent-[#4bb8c9]"
        />
        <Label spec={spec} />
        <Help spec={spec} />
      </label>
    );
  }

  return (
    <label className="block">
      <Label spec={spec} />
      <div className="mt-1">
        {spec.type === "textarea" && (
          <textarea
            value={typeof value === "string" ? value : ""}
            rows={3}
            onChange={(event) =>
              onChange(event.target.value === "" ? undefined : event.target.value)
            }
            className={inputClass}
          />
        )}

        {spec.type === "text" && (
          <input
            type="text"
            value={typeof value === "string" ? value : ""}
            onChange={(event) =>
              onChange(event.target.value === "" ? undefined : event.target.value)
            }
            className={inputClass}
          />
        )}

        {spec.type === "color" && (
          <span className="flex items-center gap-2">
            <input
              type="color"
              value={typeof value === "string" ? value : "#ffffff"}
              onChange={(event) => onChange(event.target.value)}
              className="size-9 rounded border border-cop-line/40 bg-cop-deep"
            />
            <input
              type="text"
              value={typeof value === "string" ? value : ""}
              onChange={(event) =>
                onChange(
                  event.target.value === "" ? undefined : event.target.value,
                )
              }
              className={inputClass}
            />
          </span>
        )}

        {spec.type === "number" && (
          <input
            type="number"
            value={typeof value === "number" ? value : ""}
            onChange={(event) =>
              onChange(
                event.target.value === "" ? undefined : Number(event.target.value),
              )
            }
            className={inputClass}
          />
        )}

        {spec.type === "select" && (
          <select
            value={typeof value === "string" ? value : ""}
            onChange={(event) =>
              onChange(event.target.value === "" ? undefined : event.target.value)
            }
            className={inputClass}
          >
            <option value="">— none —</option>
            {(spec.optionsFrom
              ? (options[spec.optionsFrom] ?? [])
              : (spec.options ?? []).map((option) => ({
                  value: option,
                  label: option,
                }))
            ).map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        )}

        {spec.type === "stringList" && (
          <StringListInput value={value} onChange={onChange} />
        )}

        {spec.type === "objectList" && (
          <ObjectListInput
            spec={spec}
            value={value}
            onChange={onChange}
            options={options}
          />
        )}

        {spec.type === "json" && <JsonInput value={value} onChange={onChange} />}
      </div>
      <Help spec={spec} />
    </label>
  );
}
