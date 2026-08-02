"use client";

import {
  createElement,
  startTransition,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, type LucideIcon } from "lucide-react";

import { cn } from "@/shared/lib/utils";

/** Grayscale helper action in dropdown footers (e.g. “Can't find your category?”). */
export const searchableSelectFooterActionClass =
  "w-full cursor-pointer rounded-sm px-2 py-1.5 text-left text-sm font-medium text-muted-foreground hover:text-foreground hover:underline";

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
  /** When false, the trigger is a button (pick-only, no typing). Default true. */
  searchable?: boolean;
  /** When typing, offer “use this text” if it is not in the list. */
  allowCustomValue?: boolean;
  /** When the query is empty, show only these options (full `options` still used once the user types). */
  suggestedOptions?: readonly string[];
  /** Shown below options (e.g. “Can’t find your category?”). */
  listFooter?: ReactNode;
  /** Optional icon per option value (e.g. category industry glyphs). */
  getOptionIcon?: (value: string, label: string) => LucideIcon | undefined;
  /** Optional className for option icons. */
  getOptionIconClassName?: (value: string, label: string) => string | undefined;
  /** Display label for a stored option value (value stays canonical). */
  getOptionLabel?: (value: string) => string;
  /** Let the trigger grow to fit the selected label (no ellipsis when closed). */
  triggerFitContent?: boolean;
  /** Minimum width (px) for the dropdown panel. */
  listMinWidth?: number;
  /** Align dropdown to the anchor’s trailing edge (opens toward the left). */
  listAlign?: "start" | "end";
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}>;

type ListLayout = Readonly<{
  maxHeight: number;
  placement: "bottom" | "top";
  left: number;
  width: number;
  top?: number;
  bottom?: number;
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
  getOptionLabel?: (value: string) => string,
): string {
  if (allValue !== undefined && value === allValue) {
    return allLabel ?? placeholder ?? "";
  }
  if (value.trim()) return getOptionLabel?.(value) ?? value;
  return placeholder ?? "";
}

/** Portaled list marker — Dialog must ignore outside dismiss for this node. */
export const SEARCHABLE_SELECT_LIST_ATTR = "data-searchable-select-list";
export const SEARCHABLE_SELECT_LIST_SELECTOR = `[${SEARCHABLE_SELECT_LIST_ATTR}]`;

function resolveListPortalRoot(): HTMLElement | null {
  if (typeof document === "undefined") return null;
  // Always body + fixed so overflow:hidden dialogs do not clip the menu.
  return document.body;
}

function useListLayout(
  open: boolean,
  anchorRef: React.RefObject<HTMLElement | null>,
  listAlign: "start" | "end",
  listMinWidth: number | undefined,
) {
  const [layout, setLayout] = useState<ListLayout | null>(null);

  useEffect(() => {
    if (!open) return;

    const update = () => {
      const anchor = anchorRef.current;
      if (!anchor) return;
      const rect = anchor.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) {
        setLayout(null);
        return;
      }

      const margin = 8;
      const gap = 2;
      const viewportBottomInset = 24;
      const viewportTopInset = 12;
      const preferredMaxHeight = Math.min(320, window.innerHeight * 0.5);
      const spaceBelow =
        window.innerHeight - rect.bottom - gap - margin - viewportBottomInset;
      const spaceAbove = rect.top - gap - margin - viewportTopInset;
      // Prefer opening upward when the trigger sits in the lower half (e.g. above a map).
      const placement: ListLayout["placement"] =
        spaceBelow < 220 && spaceAbove > spaceBelow ? "top" : "bottom";
      const available =
        placement === "bottom" ? spaceBelow : spaceAbove;
      const maxHeight = Math.max(
        120,
        Math.min(preferredMaxHeight, available),
      );
      const width = Math.max(rect.width, listMinWidth ?? 0);
      const left =
        listAlign === "end" ? rect.right - width : rect.left;

      setLayout(
        placement === "bottom"
          ? {
              maxHeight,
              placement,
              left,
              width,
              top: rect.bottom + gap,
            }
          : {
              maxHeight,
              placement,
              left,
              width,
              bottom: window.innerHeight - rect.top + gap,
            },
      );
    };

    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [anchorRef, listAlign, listMinWidth, open]);

  return open ? layout : null;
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
  searchable = true,
  allowCustomValue = false,
  suggestedOptions,
  listFooter,
  getOptionIcon,
  getOptionIconClassName,
  getOptionLabel,
  triggerFitContent = false,
  listMinWidth,
  listAlign = "start",
  open: openProp,
  onOpenChange,
}: SearchableSelectProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const isControlled = openProp !== undefined;
  const open = isControlled ? openProp : uncontrolledOpen;
  const [query, setQuery] = useState("");
  const [highlightIndex, setHighlightIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const listScrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listId = useId();
  const portalReady = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const [portalRoot, setPortalRoot] = useState<HTMLElement | null>(null);

  const openDropdown = useCallback(() => {
    if (!isControlled) {
      setUncontrolledOpen(true);
    }
    setPortalRoot(resolveListPortalRoot());
    onOpenChange?.(true);
  }, [isControlled, onOpenChange]);

  const closeDropdown = useCallback(() => {
    if (!isControlled) {
      setUncontrolledOpen(false);
    }
    setPortalRoot(null);
    onOpenChange?.(false);
    setQuery("");
    setHighlightIndex(0);
  }, [isControlled, onOpenChange]);

  const listLayout = useListLayout(open, containerRef, listAlign, listMinWidth);

  useEffect(() => {
    if (!isControlled) return;
    if (!open) {
      startTransition(() => setPortalRoot(null));
      return;
    }
    startTransition(() => {
      setPortalRoot(resolveListPortalRoot());
    });
  }, [isControlled, open]);

  const displayLabel = resolveDisplayLabel(
    value,
    allValue,
    allLabel,
    placeholder,
    getOptionLabel,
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
      const label = getOptionLabel?.(option) ?? option;
      if (matches(label) || matches(option)) {
        entries.push({ kind: "option", value: option, label });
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
          label: getOptionLabel?.(trimmedValue) ?? trimmedValue,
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
    getOptionLabel,
    options,
    pinnedOptions,
    suggestedOptions,
    trimmedQuery,
    value,
  ]);

  const close = useCallback(() => {
    closeDropdown();
  }, [closeDropdown]);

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
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (containerRef.current?.contains(target)) return;
      if (listScrollRef.current?.contains(target)) return;
      close();
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [close, open]);

  useEffect(() => {
    if (!open) return;
    const el = listScrollRef.current;
    if (!el) return;

    const onWheel = (event: WheelEvent) => {
      // Own the wheel so the dialog/page behind never steals it.
      event.preventDefault();
      event.stopPropagation();
      el.scrollTop += event.deltaY;
    };

    el.addEventListener("wheel", onWheel, { capture: true, passive: false });
    return () => el.removeEventListener("wheel", onWheel, { capture: true });
  }, [open, listLayout]);

  useEffect(() => {
    if (!open || !listScrollRef.current) return;
    const highlighted = listScrollRef.current.querySelector(
      `[id="${listId}-${activeHighlightIndex}"]`,
    );
    highlighted?.scrollIntoView({ block: "nearest" });
  }, [activeHighlightIndex, listId, open]);

  const openList = useCallback(() => {
    if (disabled) return;
    openDropdown();
    requestAnimationFrame(() => {
      if (searchable) {
        inputRef.current?.focus();
        inputRef.current?.select();
      } else {
        triggerRef.current?.focus();
      }
    });
  }, [disabled, openDropdown, searchable]);

  useEffect(() => {
    if (!open || searchable) return;
    const idx = listEntries.findIndex((entry) => entry.value === value);
    queueMicrotask(() => setHighlightIndex(idx >= 0 ? idx : 0));
  }, [listEntries, open, searchable, value]);

  const onListKeyDown = (event: KeyboardEvent<HTMLInputElement | HTMLButtonElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      if (searchable) {
        inputRef.current?.blur();
      } else {
        triggerRef.current?.blur();
      }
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
      if (searchable) {
        inputRef.current?.blur();
      } else {
        triggerRef.current?.blur();
      }
    }
  };

  const inputValue = open
    ? showAllLabelWhileOpen
      ? (allLabel ?? "")
      : query
    : displayLabel;

  const closedTriggerIcon =
    searchable && open
      ? undefined
      : getOptionIcon?.(value, displayLabel);
  const closedTriggerIconClassName =
    searchable && open
      ? undefined
      : getOptionIconClassName?.(value, displayLabel);

  const closedDisplayText =
    displayLabel || placeholder || "";
  const showClosedDisplay = !open && closedDisplayText.length > 0;

  const listbox =
    portalReady && open && listLayout && portalRoot ? (
      <div
        ref={listScrollRef}
        data-searchable-select-list=""
        style={{
          position: "fixed",
          // Above Leaflet panes (~200–700) and dialog (z-50).
          zIndex: 1100,
          maxHeight: listLayout.maxHeight,
          width: listLayout.width,
          left: listLayout.left,
          top: listLayout.top,
          bottom: listLayout.bottom,
          // Modal dialogs set body { pointer-events: none }; re-enable on this
          // portaled list or clicks/wheel fall through to the overlay and dismiss.
          pointerEvents: "auto",
        }}
        className="pointer-events-auto touch-pan-y overflow-y-auto overscroll-y-contain rounded-md border bg-popover text-popover-foreground shadow-md [scrollbar-gutter:stable]"
        onPointerDown={(event) => {
          // Keep Dialog from treating the portaled list as an outside click.
          event.stopPropagation();
        }}
      >
        <ul
          id={listId}
          role="listbox"
          className="p-1 pb-4"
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
            const optionIconClassName = getOptionIconClassName?.(
              entry.value,
              entry.label,
            );

            return (
              <li
                key={`${entry.kind}-${entry.value}`}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={selected}
                className={cn(
                  "relative flex cursor-pointer select-none items-center rounded-sm py-1.5 pl-2 pr-8 text-sm outline-none transition-colors duration-150",
                  isFirstPinned && index > 0 && "mt-1 border-t border-border pt-2",
                  highlighted && "bg-muted text-foreground",
                  !highlighted && "hover:bg-muted hover:text-foreground",
                  entry.kind === "custom" && "text-muted-foreground",
                )}
                onMouseEnter={() => setHighlightIndex(index)}
                onPointerDown={(event) => {
                  // Prevent focus move + keep Dialog dismiss handlers from
                  // treating this as an outside interaction after unmount.
                  event.preventDefault();
                  event.stopPropagation();
                }}
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  selectEntry(entry);
                }}
              >
                <span className="flex min-w-0 items-center gap-2">
                  {renderLucideIcon(
                    optionIcon,
                    cn("size-4 shrink-0 opacity-90", optionIconClassName),
                  )}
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
            className="mt-1 list-none border-t border-border pt-1 pb-1"
            onMouseDown={(event) => event.preventDefault()}
            onPointerDown={(event) => event.stopPropagation()}
          >
            {listFooter}
          </li>
        ) : null}
        </ul>
      </div>
    ) : null;

  const portaledListbox =
    listbox != null && portalRoot
      ? createPortal(listbox, portalRoot)
      : null;

  const triggerShellClass = cn(
    "flex h-9 w-full items-center gap-1.5 rounded-md border border-input bg-background py-2 text-sm shadow-sm ring-offset-background",
    triggerFitContent ? "px-2.5" : "px-3",
    "focus-within:ring-1 focus-within:ring-inset focus-within:ring-ring",
    disabled && "cursor-not-allowed opacity-50",
  );

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative min-w-0",
        triggerFitContent && "w-max max-w-full",
        className,
      )}
    >
      {searchable ? (
        <div className={cn(triggerShellClass, "cursor-pointer")}>
          <div className="relative flex min-h-5 min-w-0 flex-1 items-center">
            {showClosedDisplay ? (
              <span
                className={cn(
                  "flex items-center gap-1.5 whitespace-nowrap text-sm",
                  !displayLabel && "text-muted-foreground",
                )}
                aria-hidden
              >
                {renderLucideIcon(
                  closedTriggerIcon,
                  cn("size-4 shrink-0 opacity-90", closedTriggerIconClassName),
                )}
                <span>{closedDisplayText}</span>
              </span>
            ) : null}
            <input
              ref={inputRef}
              id={id}
              type="text"
              autoComplete="off"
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
                if (!open) openDropdown();
              }}
              onFocus={() => {
                if (disabled) return;
                openDropdown();
                setQuery("");
              }}
              onKeyDown={onListKeyDown}
            />
          </div>
          <button
            type="button"
            tabIndex={-1}
            disabled={disabled}
            aria-hidden
            className="shrink-0 cursor-pointer rounded-sm text-muted-foreground hover:text-foreground disabled:cursor-not-allowed disabled:pointer-events-none"
            onClick={() => (open ? close() : openList())}
          >
            <ChevronDown
              className={cn(
                "size-4 opacity-50 transition-transform",
                open && "rotate-180",
              )}
            />
          </button>
        </div>
      ) : (
        <button
          ref={triggerRef}
          id={id}
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={
            open && listEntries[activeHighlightIndex]
              ? `${listId}-${activeHighlightIndex}`
              : undefined
          }
          aria-label={ariaLabel}
          disabled={disabled}
          title={displayLabel || undefined}
          className={cn(
            triggerShellClass,
            "cursor-pointer text-left outline-none disabled:cursor-not-allowed",
          )}
          onClick={() => (open ? close() : openList())}
          onKeyDown={onListKeyDown}
        >
          <span
            className={cn(
              "flex min-w-0 flex-1 items-center gap-1.5 truncate",
              !displayLabel && "text-muted-foreground",
            )}
          >
            {renderLucideIcon(
              closedTriggerIcon,
              cn("size-4 shrink-0 opacity-90", closedTriggerIconClassName),
            )}
            <span className="truncate">
              {displayLabel || placeholder || ""}
            </span>
          </span>
          <ChevronDown
            className={cn(
              "size-4 shrink-0 opacity-50 transition-transform",
              open && "rotate-180",
            )}
            aria-hidden
          />
        </button>
      )}

      {portaledListbox}
    </div>
  );
}
