"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import { Trash2 } from "lucide-react";

import { cn } from "@/shared/lib/utils";

export type SegmentedControlOption<T extends string> = Readonly<{
  value: T;
  label: ReactNode;
  ariaLabel?: string;
}>;

export type SegmentedControlProps<T extends string> = Readonly<{
  value: T;
  onChange: (value: T) => void;
  options: ReadonlyArray<SegmentedControlOption<T>>;
  ariaLabel: string;
  className?: string;
  controlClassName?: string;
  compact?: boolean;
  size?: "default" | "sm" | "md";
  /** Equal-width segments on narrow viewports (flex-1). */
  stretch?: boolean;
  /** Horizontal scroll with edge fades when options overflow. */
  scrollable?: boolean;
  /** track = pill in a bordered row; chips = standalone filter chips */
  variant?: "track" | "chips";
  canRemove?: (value: T) => boolean;
  onRemove?: (value: T) => void;
  getRemoveAriaLabel?: (value: T) => string;
}>;

type IndicatorState = Readonly<{
  left: number;
  width: number;
  ready: boolean;
}>;

const INDICATOR_INITIAL: IndicatorState = { left: 0, width: 0, ready: false };
const INDICATOR_EPSILON = 0.5;

/** Delete control on tab — visible on hover (matches catalogue card controls). */
const segmentRemoveHoverClass =
  "pointer-events-none opacity-0 transition-opacity duration-150 ease-out motion-reduce:transition-none group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100 focus-visible:pointer-events-auto focus-visible:opacity-100";

const segmentRemoveButtonClass =
  "absolute right-1 top-1/2 z-20 flex size-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-background/90 text-brand-muted shadow-sm transition-[color,background-color,box-shadow] duration-150 ease-out motion-reduce:transition-none hover:bg-background hover:text-brand-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1";

const segmentRemovableLabelClass =
  "transition-[padding] duration-150 ease-out motion-reduce:transition-none group-hover:pr-5 group-focus-within:pr-5";

export function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
  className,
  controlClassName,
  compact = false,
  size = "default",
  stretch = false,
  scrollable = false,
  variant = "track",
  canRemove,
  onRemove,
  getRemoveAriaLabel,
}: SegmentedControlProps<T>) {
  const trackSizeClass = size === "md" ? "business-segmented-control-md" : undefined;
  const itemSizeClass =
    size === "md"
      ? "business-segment-item-md"
      : size === "sm"
        ? "h-8 px-3 text-xs leading-tight"
        : undefined;

  const containerRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef(new Map<T, HTMLButtonElement>());
  const [indicatorState, setIndicator] = useState<IndicatorState>(INDICATOR_INITIAL);

  const updateIndicator = useCallback(() => {
    const container = containerRef.current;
    const activeEl = tabRefs.current.get(value);
    if (!container || !activeEl) return;

    const containerRect = container.getBoundingClientRect();
    const activeRect = activeEl.getBoundingClientRect();

    const nextLeft = activeRect.left - containerRect.left;
    const nextWidth = activeRect.width;
    setIndicator((prev) => {
      const leftUnchanged = Math.abs(prev.left - nextLeft) < INDICATOR_EPSILON;
      const widthUnchanged = Math.abs(prev.width - nextWidth) < INDICATOR_EPSILON;
      if (prev.ready && leftUnchanged && widthUnchanged) {
        return prev;
      }

      return {
        left: nextLeft,
        width: nextWidth,
        ready: true,
      };
    });
  }, [value]);

  const scrollActiveTabIntoView = useCallback(() => {
    const scrollEl = scrollRef.current;
    const activeEl = tabRefs.current.get(value);
    if (!scrollEl || !activeEl) return;

    const scrollRect = scrollEl.getBoundingClientRect();
    const activeRect = activeEl.getBoundingClientRect();

    if (activeRect.left < scrollRect.left) {
      scrollEl.scrollLeft -= scrollRect.left - activeRect.left;
    } else if (activeRect.right > scrollRect.right) {
      scrollEl.scrollLeft += activeRect.right - scrollRect.right;
    }
  }, [value]);

  useLayoutEffect(() => {
    updateIndicator();
  }, [updateIndicator, options]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver(updateIndicator);
    observer.observe(container);
    const scrollEl = scrollRef.current;
    if (scrollEl) observer.observe(scrollEl);

    window.addEventListener("resize", updateIndicator);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateIndicator);
    };
  }, [updateIndicator]);

  useEffect(() => {
    if (!scrollable) return;

    const scrollEl = scrollRef.current;
    if (!scrollEl) return;

    const onScroll = () => updateIndicator();
    scrollEl.addEventListener("scroll", onScroll, { passive: true });

    return () => scrollEl.removeEventListener("scroll", onScroll);
  }, [scrollable, updateIndicator]);

  useLayoutEffect(() => {
    if (!scrollable) return;
    scrollActiveTabIntoView();
  }, [scrollable, scrollActiveTabIntoView, value]);

  const focusValue = (next: T) => {
    tabRefs.current.get(next)?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const values = options.map((option) => option.value);
    const index = values.indexOf(value);
    if (index < 0) return;

    let nextIndex: number | null = null;
    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown":
        nextIndex = (index + 1) % values.length;
        break;
      case "ArrowLeft":
      case "ArrowUp":
        nextIndex = (index - 1 + values.length) % values.length;
        break;
      case "Home":
        nextIndex = 0;
        break;
      case "End":
        nextIndex = values.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    const nextValue = values[nextIndex];
    onChange(nextValue);
    focusValue(nextValue);
  };

  const handleRemoveClick = (
    event: MouseEvent | KeyboardEvent,
    optionValue: T,
  ) => {
    event.preventDefault();
    event.stopPropagation();
    onRemove?.(optionValue);
  };

  const renderRemoveControl = (optionValue: T) => {
    if (!onRemove || !canRemove?.(optionValue)) return null;

    const removeAriaLabel = getRemoveAriaLabel?.(optionValue) ?? "Remove";

    return (
      <span
        role="button"
        tabIndex={-1}
        aria-label={removeAriaLabel}
        className={cn(segmentRemoveHoverClass, segmentRemoveButtonClass)}
        onClick={(event) => handleRemoveClick(event, optionValue)}
        onKeyDown={(event) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          handleRemoveClick(event, optionValue);
        }}
      >
        <Trash2 className="size-2.5 shrink-0" strokeWidth={2} aria-hidden />
      </span>
    );
  };

  const tabButtons = options.map((option) => {
    const isActive = value === option.value;
    const isRemovable = Boolean(onRemove && canRemove?.(option.value));

    if (variant === "chips") {
      return (
        <button
          key={option.value}
          ref={(node) => {
            if (node) tabRefs.current.set(option.value, node);
            else tabRefs.current.delete(option.value);
          }}
          type="button"
          role="tab"
          aria-selected={isActive}
          aria-label={option.ariaLabel}
          tabIndex={isActive ? 0 : -1}
          onClick={() => onChange(option.value)}
          className={cn(
            "relative inline-flex max-w-full items-center justify-center",
            "business-segment-chip",
            compact && "business-segment-chip-compact",
            itemSizeClass,
            isRemovable && "group",
            isActive
              ? "business-segment-chip-active"
              : "business-segment-chip-inactive",
          )}
        >
          <span
            className={cn(
              "min-w-0 truncate",
              isRemovable && segmentRemovableLabelClass,
            )}
          >
            {option.label}
          </span>
          {isRemovable ? renderRemoveControl(option.value) : null}
        </button>
      );
    }

    return (
      <button
        key={option.value}
        ref={(node) => {
          if (node) tabRefs.current.set(option.value, node);
          else tabRefs.current.delete(option.value);
        }}
        type="button"
        role="tab"
        aria-selected={isActive}
        aria-label={option.ariaLabel}
        tabIndex={isActive ? 0 : -1}
        onClick={() => onChange(option.value)}
        className={cn(
          "relative z-10 inline-flex max-w-full items-center justify-center",
          "business-segment-item",
          compact && "business-segment-item-compact",
          itemSizeClass,
          stretch && "business-segment-item-stretch flex-1",
          isRemovable && "group",
          isActive ? "business-segment-item-active" : "business-segment-item-inactive",
        )}
      >
        <span
          className={cn(
            "min-w-0",
            stretch ? "truncate sm:overflow-visible sm:whitespace-nowrap" : "truncate",
            isRemovable && segmentRemovableLabelClass,
          )}
        >
          {option.label}
        </span>
        {isRemovable ? renderRemoveControl(option.value) : null}
      </button>
    );
  });

  const indicator =
    variant === "track" ? (
      <div
        className={cn(
          "business-segment-indicator",
          indicatorState.ready ? "opacity-100" : "opacity-0",
        )}
        style={{
          left: indicatorState.left,
          width: indicatorState.width,
        }}
        aria-hidden
      >
        <span key={value} className="business-segment-indicator-wave" />
      </div>
    ) : null;

  const trackButtons = (
    <>
      {indicator}
      {tabButtons}
    </>
  );

  const control =
    variant === "chips" ? (
      scrollable ? (
        <div className="business-segmented-control-scrollable min-w-0 max-w-full">
          <div ref={scrollRef} className="business-segmented-scroll overflow-x-auto overflow-y-hidden">
            <div
              ref={containerRef}
              className={cn(
                "business-segment-chips inline-flex w-max max-w-full items-center",
                controlClassName,
              )}
            >
              {tabButtons}
            </div>
          </div>
        </div>
      ) : (
        <div
          ref={containerRef}
          className={cn(
            "business-segment-chips inline-flex w-max max-w-full items-center",
            controlClassName,
          )}
        >
          {tabButtons}
        </div>
      )
    ) : scrollable ? (
      <div
        className={cn(
          "business-segmented-control business-segmented-control-scrollable w-fit max-w-full",
          trackSizeClass,
          size === "sm" && "p-0",
          controlClassName,
        )}
      >
        <div ref={scrollRef} className="business-segmented-scroll overflow-x-auto overflow-y-hidden">
          <div
            ref={containerRef}
            className="relative inline-flex w-max items-center gap-0"
          >
            {trackButtons}
          </div>
        </div>
      </div>
    ) : (
      <div
        ref={containerRef}
        className={cn(
          "business-segmented-control w-full min-w-0 max-w-full",
          !stretch && "sm:w-fit",
          trackSizeClass,
          size === "sm" && "p-0",
          controlClassName,
        )}
      >
        {trackButtons}
      </div>
    );

  return (
    <div
      className={cn(
        "min-w-0",
        stretch ? "shrink" : "shrink-0",
        scrollable && "max-w-full",
        className,
      )}
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
    >
      {control}
    </div>
  );
}
