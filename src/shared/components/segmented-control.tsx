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
  /** Equal-width segments on narrow viewports (flex-1). */
  stretch?: boolean;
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
  stretch = false,
}: SegmentedControlProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef(new Map<T, HTMLButtonElement>());
  const [indicator, setIndicator] = useState<IndicatorState>(INDICATOR_INITIAL);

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

  useLayoutEffect(() => {
    updateIndicator();
  }, [updateIndicator, options]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver(updateIndicator);
    observer.observe(container);
    window.addEventListener("resize", updateIndicator);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateIndicator);
    };
  }, [updateIndicator]);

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

  return (
    <div
      className={cn("min-w-0 shrink-0", className)}
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
    >
      <div
        ref={containerRef}
        className={cn(
          "business-segmented-control w-full min-w-0 max-w-full sm:w-fit",
          controlClassName,
        )}
      >
        <div
          className={cn(
            "business-segment-indicator",
            indicator.ready ? "opacity-100" : "opacity-0",
          )}
          style={{
            width: indicator.width,
            transform: `translateX(${indicator.left}px)`,
          }}
          aria-hidden
        >
          <span key={value} className="business-segment-indicator-wave" />
        </div>

        {options.map((option) => {
          const isActive = value === option.value;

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
                stretch && "min-w-0 flex-1 sm:flex-none",
                isActive
                  ? "business-segment-item-active"
                  : "business-segment-item-inactive",
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
