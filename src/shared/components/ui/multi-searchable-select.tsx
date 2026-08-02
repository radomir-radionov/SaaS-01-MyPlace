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

type MultiSearchableSelectProps = Readonly<{
  values: readonly string[];
  onValuesChange: (values: string[]) => void;
  options: readonly string[];
  disabled?: boolean;
  id?: string;
  "aria-label"?: string;
  placeholder?: string;
  className?: string;
  emptyMessage?: string;
  /** Options always listed at the bottom (e.g. “Other”). */
  pinnedOptions?: readonly { value: string; label: string }[];
  /** When typing, offer “use this text” if it is not in the list. */
  allowCustomValue?: boolean;
  /** When the query is empty, show only these options (full `options` still used once the user types). */
  suggestedOptions?: readonly string[];
  /** Shown below options. */
  listFooter?: ReactNode;
  /** Optional icon per option value. */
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
  leadingAction?: Readonly<{
    label: string;
    onClick: () => void;
    disabled?: boolean;
    icon?: LucideIcon;
    iconNode?: ReactNode;
    className?: string;
  }>;
  trailingAction?: Readonly<{
    label: string;
    onClick: () => void;
    disabled?: boolean;
    icon?: LucideIcon;
    iconNode?: ReactNode;
    className?: string;
  }>;
  /** When false, trigger is a button (no type-to-search). Use for short fixed lists. */
  searchable?: boolean;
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

function ActionIconButton({
  label,
  disabled,
  onClick,
  iconNode,
  className,
}: Readonly<{
  label: string;
  disabled: boolean;
  onClick: () => void;
  iconNode: ReactNode;
  className?: string;
}>) {
  return (
    <span className="group relative shrink-0">
      <button
        type="button"
        tabIndex={-1}
        aria-label={label}
        disabled={disabled}
        className={cn(
          "inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-transparent p-0.5 text-muted-foreground hover:text-foreground disabled:cursor-not-allowed disabled:pointer-events-none disabled:opacity-50",
          className,
        )}
        onPointerDown={(event) => {
          event.preventDefault();
          event.stopPropagation();
          onClick();
        }}
      >
        {iconNode}
      </button>
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded bg-foreground px-2 py-1 text-xs font-medium text-background opacity-0 shadow-sm transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
      >
        {label}
      </span>
    </span>
  );
}

function normalizeSelection(values: readonly string[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const raw of values) {
    const v = raw.trim();
    if (!v) continue;
    if (seen.has(v)) continue;
    seen.add(v);
    out.push(v);
  }
  return out;
}

function buildClosedLabel(
  values: readonly string[],
  placeholder: string | undefined,
  getOptionLabel?: (value: string) => string,
): string {
  if (values.length === 0) return placeholder ?? "";
  const first = values[0] ?? "";
  const firstLabel = getOptionLabel?.(first) ?? first;
  if (values.length === 1) return firstLabel;
  return `${firstLabel} +${values.length - 1}`;
}

export function MultiSearchableSelect({
  values,
  onValuesChange,
  options,
  disabled = false,
  id,
  "aria-label": ariaLabel,
  placeholder,
  className,
  emptyMessage = "No matches",
  pinnedOptions,
  allowCustomValue = false,
  suggestedOptions,
  listFooter,
  getOptionIcon,
  getOptionIconClassName,
  getOptionLabel,
  triggerFitContent = false,
  listMinWidth,
  listAlign = "start",
  leadingAction,
  trailingAction,
  searchable = true,
  open: openProp,
  onOpenChange,
}: MultiSearchableSelectProps) {
  const normalizedValues = useMemo(() => normalizeSelection(values), [values]);
  const selectedSet = useMemo(
    () => new Set(normalizedValues),
    [normalizedValues],
  );

  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const isControlled = openProp !== undefined;
  const open = isControlled ? openProp : uncontrolledOpen;
  const [query, setQuery] = useState("");
  const [highlightIndex, setHighlightIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const listScrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const portalReady = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const [portalRoot, setPortalRoot] = useState<HTMLElement | null>(null);

  const setOpen = useCallback(
    (next: boolean) => {
      if (!isControlled) {
        setUncontrolledOpen(next);
      }
      if (next) {
        setPortalRoot(resolveListPortalRoot());
      } else {
        setPortalRoot(null);
      }
      onOpenChange?.(next);
    },
    [isControlled, onOpenChange],
  );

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

  const trimmedQuery = query.trim();

  const listEntries = useMemo((): ListEntry[] => {
    const needle = trimmedQuery.toLowerCase();
    const matches = (label: string) =>
      !needle || label.toLowerCase().includes(needle);

    const entries: ListEntry[] = [];
    const optionsToShow =
      trimmedQuery.length > 0 || !suggestedOptions?.length
        ? options
        : suggestedOptions;

    for (const option of optionsToShow) {
      const label = getOptionLabel?.(option) ?? option;
      if (matches(label) || matches(option)) {
        entries.push({ kind: "option", value: option, label });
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
  }, [allowCustomValue, getOptionLabel, options, pinnedOptions, suggestedOptions, trimmedQuery]);

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
    setHighlightIndex(0);
  }, [setOpen]);

  const toggleValue = useCallback(
    (raw: string) => {
      const value = raw.trim();
      if (!value) return;
      const next = new Set(selectedSet);
      if (next.has(value)) next.delete(value);
      else next.add(value);
      onValuesChange([...next]);
    },
    [onValuesChange, selectedSet],
  );

  const activeHighlightIndex = Math.min(
    highlightIndex,
    Math.max(listEntries.length - 1, 0),
  );

  useEffect(() => {
    if (!open) return;
    const onDocumentPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (containerRef.current?.contains(target)) return;
      if (listScrollRef.current?.contains(target)) return;
      if (
        target instanceof Element &&
        target.closest("[data-catalog-filter-floating]")
      ) {
        return;
      }
      close();
    };
    document.addEventListener("pointerdown", onDocumentPointerDown);
    return () =>
      document.removeEventListener("pointerdown", onDocumentPointerDown);
  }, [close, open]);

  useEffect(() => {
    if (!open) return;
    const el = listScrollRef.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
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
    setOpen(true);
    if (!searchable) return;
    requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    });
  }, [disabled, searchable, setOpen]);

  const onTriggerKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      if (searchable) {
        inputRef.current?.blur();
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
      toggleValue(entry.value);
    }
  };

  const closedDisplayText = buildClosedLabel(
    normalizedValues,
    placeholder,
    getOptionLabel,
  );
  const showClosedDisplay =
    !searchable || (!open && closedDisplayText.length > 0);
  const openPlaceholderText =
    open && query.length === 0 && normalizedValues.length > 0
      ? closedDisplayText
      : placeholder;

  const listbox =
    portalReady && open && listLayout && portalRoot ? (
      <div
        ref={listScrollRef}
        style={{
          position: "fixed",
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
        data-catalog-filter-floating=""
        data-searchable-select-list=""
        className="pointer-events-auto touch-pan-y overflow-y-auto overscroll-y-contain rounded-md border bg-popover text-popover-foreground shadow-md [scrollbar-gutter:stable]"
        onPointerDown={(event) => event.stopPropagation()}
      >
        <ul
          id={listId}
          role="listbox"
          className={cn("p-1", listFooter ? "pb-4" : "pb-1")}
        >
          {listEntries.length === 0 ? (
            <li className="px-2 py-2 text-sm text-muted-foreground">
              {emptyMessage}
            </li>
          ) : (
            listEntries.map((entry, index) => {
              const selected = selectedSet.has(entry.value);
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
                    event.preventDefault();
                    event.stopPropagation();
                  }}
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    toggleValue(entry.value);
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
    listbox != null && portalRoot ? createPortal(listbox, portalRoot) : null;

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
          "flex h-9 w-full cursor-pointer items-center gap-1.5 rounded-md border border-input bg-background py-2 text-sm shadow-sm ring-offset-background",
          triggerFitContent ? "px-2.5" : "px-3",
          "focus-within:ring-1 focus-within:ring-inset focus-within:ring-ring",
          disabled && "cursor-not-allowed opacity-50",
        )}
      >
        {leadingAction ? (
          <>
            <ActionIconButton
              label={leadingAction.label}
              disabled={Boolean(disabled || leadingAction.disabled)}
              onClick={leadingAction.onClick}
            className={leadingAction.className}
              iconNode={
                leadingAction.iconNode ??
                renderLucideIcon(leadingAction.icon, "size-4 opacity-80")
              }
            />
            <span
              className="mx-0.5 h-4 w-px shrink-0 bg-border"
              aria-hidden
            />
          </>
        ) : null}

        <div
          className={cn(
            "relative flex min-h-5 min-w-0 flex-1 items-center",
            !searchable && "cursor-pointer",
          )}
        >
          {searchable ? (
            <>
              {showClosedDisplay ? (
                <span
                  className={cn(
                    "flex min-w-0 items-center gap-1.5 whitespace-nowrap text-sm",
                    normalizedValues.length === 0 && "text-muted-foreground",
                  )}
                  aria-hidden
                >
                  <span className="min-w-0 truncate">{closedDisplayText}</span>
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
                value={open ? query : closedDisplayText}
                placeholder={open ? openPlaceholderText : undefined}
                title={!open && closedDisplayText ? closedDisplayText : undefined}
                className={cn(
                  "w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed",
                  open ? "relative min-w-0 truncate" : "absolute inset-0 opacity-0",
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
                onKeyDown={onTriggerKeyDown}
              />
            </>
          ) : (
            <button
              type="button"
              id={id}
              role="combobox"
              aria-expanded={open}
              aria-controls={listId}
              aria-label={ariaLabel}
              disabled={disabled}
              className={cn(
                "flex w-full min-w-0 items-center truncate bg-transparent text-left text-sm outline-none disabled:cursor-not-allowed",
                normalizedValues.length === 0 && "text-muted-foreground",
              )}
              onClick={() => (open ? close() : openList())}
              onKeyDown={onTriggerKeyDown}
            >
              {closedDisplayText || placeholder}
            </button>
          )}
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
        {trailingAction ? (
          <>
            <span
              className="mx-0.5 h-4 w-px shrink-0 bg-border"
              aria-hidden
            />
            <ActionIconButton
              label={trailingAction.label}
              disabled={Boolean(disabled || trailingAction.disabled)}
              onClick={trailingAction.onClick}
              className={trailingAction.className}
              iconNode={
                trailingAction.iconNode ??
                renderLucideIcon(trailingAction.icon, "size-4 opacity-80")
              }
            />
          </>
        ) : null}
      </div>

      {portaledListbox}
    </div>
  );
}

