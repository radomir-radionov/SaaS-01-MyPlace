"use client";

import {
  createElement,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, type LucideIcon } from "lucide-react";

import { cn } from "@/shared/lib/utils";

type SearchableSelectProps = Readonly<{
  value: string;
  onValueChange: (value: string) => void;
  options: readonly string[];
  disabled?: boolean;
  id?: string;
  "aria-label"?: string;
  placeholder?: string;
  className?: string;
  /** Sentinel value for “no specific choice” (e.g. all categories). */
  allValue?: string;
  allLabel?: string;
  emptyMessage?: string;
  /** Options always listed at the bottom (e.g. “Other”). */
  pinnedOptions?: readonly { value: string; label: string }[];
  /** When typing, offer “use this text” if it is not in the list. */
  allowCustomValue?: boolean;
  /** When the query is empty, show only these options (full `options` still used once the user types). */
  suggestedOptions?: readonly string[];
  /** Shown below options (e.g. “Can’t find your category?”). */
  listFooter?: ReactNode;
  /** Optional icon per option value (e.g. category industry glyphs). */
  getOptionIcon?: (value: string, label: string) => LucideIcon | undefined;
  /** Let the trigger grow to fit the selected label (no ellipsis when closed). */
  triggerFitContent?: boolean;
  /** Minimum width (px) for the dropdown panel. */
  listMinWidth?: number;
  /** Align dropdown to the anchor’s trailing edge (opens toward the left). */
  listAlign?: "start" | "end";
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}>;

type ListPosition = Readonly<{
  top: number;
  left: number;
  width: number;
}>;

type ListEntry =
  | { kind: "option"; value: string; label: string }
  | { kind: "custom"; value: string; label: string }
  | { kind: "pinned"; value: string; label: string };

function resolveDisplayLabel(
  value: string,
  allValue: string | undefined,
  allLabel: string | undefined,
  placeholder: string | undefined,
): string {
  if (allValue !== undefined && value === allValue) {
    return allLabel ?? placeholder ?? "";
  }
  if (value.trim()) return value;
  return placeholder ?? "";
}

function useAnchoredPosition(
  open: boolean,
  anchorRef: React.RefObject<HTMLElement | null>,
  listMinWidth: number | undefined,
  listAlign: "start" | "end",
) {
  const [position, setPosition] = useState<ListPosition | null>(null);

  useEffect(() => {
    if (!open) return;

    const update = () => {
      const anchor = anchorRef.current;
      if (!anchor) return;
      const rect = anchor.getBoundingClientRect();
      const width =
        listMinWidth != null
          ? Math.max(rect.width, listMinWidth)
          : rect.width;
      const unclampedLeft =
        listAlign === "end" ? rect.right - width : rect.left;
      const margin = 8;
      const left = Math.min(
        Math.max(unclampedLeft, margin),
        window.innerWidth - width - margin,
      );
      setPosition({
        top: rect.bottom + 4,
        left,
        width,
      });
    };

    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [anchorRef, listAlign, listMinWidth, open]);

  return open ? position : null;
}

function renderLucideIcon(
  Icon: LucideIcon | undefined,
  className: string,
) {
  if (!Icon) return null;
  return createElement(Icon, { className, "aria-hidden": true });
}

export function SearchableSelect({
  value,
  onValueChange,
  options,
  disabled = false,
  id,
  "aria-label": ariaLabel,
  placeholder,
  className,
  allValue,
  allLabel,
  emptyMessage = "No matches",
  pinnedOptions,
  allowCustomValue = false,
  suggestedOptions,
  listFooter,
  getOptionIcon,
  triggerFitContent = false,
  listMinWidth,
  listAlign = "start",
  open: openProp,
  onOpenChange,
}: SearchableSelectProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const isControlled = openProp !== undefined;
  const open = isControlled ? openProp : uncontrolledOpen;

  const setOpen = useCallback(
    (next: boolean) => {
      if (!isControlled) {
        setUncontrolledOpen(next);
      }
      onOpenChange?.(next);
    },
    [isControlled, onOpenChange],
  );
  const [query, setQuery] = useState("");
  const [highlightIndex, setHighlightIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const listPosition = useAnchoredPosition(
    open,
    containerRef,
    listMinWidth,
    listAlign,
  );

  const displayLabel = resolveDisplayLabel(
    value,
    allValue,
    allLabel,
    placeholder,
  );

  const trimmedQuery = query.trim();
  const isAllSelected =
    allValue !== undefined && value === allValue;
  const showAllLabelWhileOpen =
    open &&
    trimmedQuery === "" &&
    isAllSelected &&
    Boolean(allLabel);

  const listEntries = useMemo((): ListEntry[] => {
    const needle = trimmedQuery.toLowerCase();
    const matches = (label: string) =>
      !needle || label.toLowerCase().includes(needle);

    const entries: ListEntry[] = [];

    if (allValue !== undefined && allLabel && matches(allLabel)) {
      entries.push({ kind: "option", value: allValue, label: allLabel });
    }

    const optionsToShow =
      trimmedQuery.length > 0 || !suggestedOptions?.length
        ? options
        : suggestedOptions;

    for (const option of optionsToShow) {
      if (allValue !== undefined && option === allValue) continue;
      if (matches(option)) {
        entries.push({ kind: "option", value: option, label: option });
      }
    }

    if (
      trimmedQuery.length === 0 &&
      suggestedOptions?.length &&
      value !== allValue
    ) {
      const trimmedValue = value.trim();
      if (
        trimmedValue &&
        options.includes(trimmedValue) &&
        !entries.some((entry) => entry.value === trimmedValue)
      ) {
        entries.push({
          kind: "option",
          value: trimmedValue,
          label: trimmedValue,
        });
      }
    }

    const hasExactMatch = entries.some(
      (entry) => entry.label.toLowerCase() === trimmedQuery.toLowerCase(),
    );

    if (
      allowCustomValue &&
      trimmedQuery.length > 0 &&
      !hasExactMatch
    ) {
      entries.push({
        kind: "custom",
        value: trimmedQuery,
        label: trimmedQuery,
      });
    }

    for (const pinned of pinnedOptions ?? []) {
      if (
        matches(pinned.label) &&
        pinned.value !== allValue &&
        !entries.some((entry) => entry.value === pinned.value)
      ) {
        entries.push({
          kind: "pinned",
          value: pinned.value,
          label: pinned.label,
        });
      }
    }

    return entries;
  }, [
    allLabel,
    allValue,
    allowCustomValue,
    options,
    pinnedOptions,
    suggestedOptions,
    trimmedQuery,
    value,
  ]);

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
    setHighlightIndex(0);
  }, [setOpen]);

  const selectEntry = useCallback(
    (entry: ListEntry) => {
      onValueChange(entry.value);
      close();
    },
    [close, onValueChange],
  );

  const activeHighlightIndex = Math.min(
    highlightIndex,
    Math.max(listEntries.length - 1, 0),
  );

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        containerRef.current?.contains(target) ||
        listRef.current?.contains(target)
      ) {
        return;
      }
      close();
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [close, open]);

  const openList = useCallback(() => {
    if (disabled) return;
    setOpen(true);
    requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    });
  }, [disabled, setOpen]);

  const onInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      inputRef.current?.blur();
      return;
    }
    if (!open && (event.key === "ArrowDown" || event.key === "Enter")) {
      event.preventDefault();
      openList();
      return;
    }
    if (!open) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setHighlightIndex((index) => Math.min(index + 1, listEntries.length - 1));
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlightIndex((index) => Math.max(index - 1, 0));
      return;
    }
    if (event.key === "Enter" && listEntries.length > 0) {
      event.preventDefault();
      const entry = listEntries[activeHighlightIndex] ?? listEntries[0];
      selectEntry(entry);
      inputRef.current?.blur();
    }
  };

  const inputValue = open
    ? showAllLabelWhileOpen
      ? (allLabel ?? "")
      : query
    : displayLabel;

  const closedTriggerIcon =
    !open ? getOptionIcon?.(value, displayLabel) : undefined;

  const closedDisplayText =
    displayLabel || placeholder || "";
  const showClosedDisplay = !open && closedDisplayText.length > 0;

  const listbox =
    open && listPosition ? (
      <ul
        ref={listRef}
        id={listId}
        role="listbox"
        style={{
          position: "fixed",
          top: listPosition.top,
          left: listPosition.left,
          width: listPosition.width,
        }}
        className="z-[100] max-h-[min(24rem,70vh)] overflow-y-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md"
      >
        {listEntries.length === 0 ? (
          <li className="px-2 py-2 text-sm text-muted-foreground">{emptyMessage}</li>
        ) : (
          listEntries.map((entry, index) => {
            const selected = value === entry.value;
            const highlighted = index === activeHighlightIndex;
            const isFirstPinned =
              entry.kind === "pinned" &&
              (index === 0 || listEntries[index - 1]?.kind !== "pinned");
            const optionIcon = getOptionIcon?.(entry.value, entry.label);

            return (
              <li
                key={`${entry.kind}-${entry.value}`}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={selected}
                className={cn(
                  "relative flex cursor-default select-none items-center rounded-sm py-1.5 pl-2 pr-8 text-sm outline-none",
                  isFirstPinned && index > 0 && "mt-1 border-t border-border pt-2",
                  highlighted && "bg-accent text-accent-foreground",
                  !highlighted && "hover:bg-accent hover:text-accent-foreground",
                  entry.kind === "custom" && "text-muted-foreground",
                )}
                onMouseEnter={() => setHighlightIndex(index)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  selectEntry(entry);
                  inputRef.current?.blur();
                }}
              >
                <span className="flex min-w-0 items-center gap-2">
                  {renderLucideIcon(optionIcon, "size-4 shrink-0 opacity-70")}
                  <span className="min-w-0 break-words">{entry.label}</span>
                </span>
                {selected ? (
                  <span className="absolute right-2 flex size-3.5 items-center justify-center">
                    <Check className="size-4" aria-hidden />
                  </span>
                ) : null}
              </li>
            );
          })
        )}
        {listFooter ? (
          <li
            className="mt-1 list-none border-t border-border pt-1"
            onMouseDown={(event) => event.preventDefault()}
          >
            {listFooter}
          </li>
        ) : null}
      </ul>
    ) : null;

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative min-w-0",
        triggerFitContent && "w-max max-w-full",
        className,
      )}
    >
      <div
        className={cn(
          "flex h-9 w-full items-center gap-1.5 rounded-md border border-input bg-background py-2 text-sm shadow-sm ring-offset-background",
          triggerFitContent ? "px-2.5" : "px-3",
          "focus-within:ring-1 focus-within:ring-ring",
          disabled && "cursor-not-allowed opacity-50",
        )}
      >
        <div className="relative flex min-h-5 min-w-0 flex-1 items-center">
          {showClosedDisplay ? (
            <span
              className={cn(
                "flex items-center gap-1.5 whitespace-nowrap text-sm",
                !displayLabel && "text-muted-foreground",
              )}
              aria-hidden
            >
              {renderLucideIcon(closedTriggerIcon, "size-4 shrink-0 opacity-70")}
              <span>{closedDisplayText}</span>
            </span>
          ) : null}
          <input
            ref={inputRef}
            id={id}
            type="text"
            role="combobox"
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={
            open && listEntries[activeHighlightIndex]
              ? `${listId}-${activeHighlightIndex}`
                : undefined
            }
            aria-label={ariaLabel}
            disabled={disabled}
            value={inputValue}
            placeholder={open ? placeholder : undefined}
            title={!open && displayLabel ? displayLabel : undefined}
            className={cn(
              "w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed",
              open
                ? "relative min-w-0 truncate"
                : "absolute inset-0 opacity-0",
              (!open || showAllLabelWhileOpen || displayLabel) &&
                "text-foreground",
            )}
          onChange={(event) => {
            setQuery(event.target.value);
            setHighlightIndex(0);
            if (!open) setOpen(true);
          }}
            onFocus={() => {
              if (disabled) return;
              setOpen(true);
              setQuery("");
            }}
            onKeyDown={onInputKeyDown}
          />
        </div>
        <button
          type="button"
          tabIndex={-1}
          disabled={disabled}
          aria-hidden
          className="shrink-0 rounded-sm text-muted-foreground hover:text-foreground disabled:pointer-events-none"
          onClick={() => (open ? close() : openList())}
        >
          <ChevronDown
            className={cn("size-4 opacity-50 transition-transform", open && "rotate-180")}
          />
        </button>
      </div>

      {typeof document !== "undefined" && listbox
        ? createPortal(listbox, document.body)
        : null}
    </div>
  );
}
