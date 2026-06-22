"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";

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
  size?: "default" | "sm";
  /** Equal-width segments on narrow viewports (flex-1). */
  stretch?: boolean;
  /** Horizontal scroll with edge fades when options overflow. */
  scrollable?: boolean;
  /** track = pill in a bordered row; chips = standalone filter chips */
  variant?: "track" | "chips";
}>;

type IndicatorState = Readonly<{
  left: number;
  width: number;
  ready: boolean;
}>;

const INDICATOR_INITIAL: IndicatorState = { left: 0, width: 0, ready: false };
const INDICATOR_EPSILON = 0.5;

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
}: SegmentedControlProps<T>) {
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

  const tabButtons = options.map((option) => {
    const isActive = value === option.value;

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
            "business-segment-chip",
            compact && "business-segment-chip-compact",
            size === "sm" && "h-8 px-3 text-xs leading-none",
            isActive
              ? "business-segment-chip-active"
              : "business-segment-chip-inactive",
          )}
        >
          {option.label}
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
          "business-segment-item",
          compact && "business-segment-item-compact",
            size === "sm" && "h-8 px-3 text-xs leading-none",
          stretch && "business-segment-item-stretch min-w-0 flex-1 sm:flex-none",
          isActive ? "business-segment-item-active" : "business-segment-item-inactive",
        )}
      >
        {option.label}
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
          width: indicatorState.width,
          transform: `translateX(${indicatorState.left}px)`,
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
          <div ref={scrollRef} className="business-segmented-scroll overflow-x-auto">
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
          "business-segmented-control business-segmented-control-scrollable w-full min-w-0 max-w-full",
          size === "sm" && "h-8 p-0",
          controlClassName,
        )}
      >
        <div ref={scrollRef} className="business-segmented-scroll overflow-x-auto">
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
          "business-segmented-control w-full min-w-0 max-w-full sm:w-fit",
          size === "sm" && "h-8 p-0",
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
