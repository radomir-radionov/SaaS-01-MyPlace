"use client";

import { useCallback, useEffect, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp } from "lucide-react";

import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

const DEFAULT_THRESHOLD_PX = 320;

type ScrollToTopButtonProps = Readonly<{
  ariaLabel: string;
  scrollContainerRef?: RefObject<HTMLElement | null>;
  /** Re-bind scroll listener when a container mounts (e.g. after async load). */
  mountKey?: string | number | boolean;
  thresholdPx?: number;
  /** fixed = viewport; contained = inside a relative scroll parent */
  position?: "fixed" | "contained";
  className?: string;
}>;

export function ScrollToTopButton({
  ariaLabel,
  scrollContainerRef,
  mountKey,
  thresholdPx = DEFAULT_THRESHOLD_PX,
  position = "fixed",
  className,
}: ScrollToTopButtonProps) {
  const [show, setShow] = useState(false);
  const [portalReady, setPortalReady] = useState(false);

  useEffect(() => {
    setPortalReady(true);
  }, []);

  useEffect(() => {
    const scrollEl = scrollContainerRef?.current ?? null;

    const getScrollTop = () =>
      scrollEl
        ? scrollEl.scrollTop
        : (document.scrollingElement?.scrollTop ?? window.scrollY);

    const handleScroll = () => {
      const shouldShow = getScrollTop() > thresholdPx;
      setShow((current) => (current === shouldShow ? current : shouldShow));
    };

    const target: HTMLElement | Window = scrollEl ?? window;
    const frame = window.requestAnimationFrame(handleScroll);
    target.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.cancelAnimationFrame(frame);
      target.removeEventListener("scroll", handleScroll);
    };
  }, [mountKey, scrollContainerRef, thresholdPx]);

  const scrollToTop = useCallback(() => {
    const scrollEl = scrollContainerRef?.current;
    if (scrollEl) {
      scrollEl.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    document.scrollingElement?.scrollTo({ top: 0, behavior: "smooth" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [scrollContainerRef]);

  const button = (
    <AnimatePresence>
      {show ? (
        <motion.div
          key="scroll-to-top"
          initial={{ opacity: 0, y: 12, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.92 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className={cn(
            "pointer-events-none z-50 flex justify-end",
            position === "fixed"
              ? "fixed inset-x-0 bottom-[max(5rem,env(safe-area-inset-bottom))] px-5 sm:bottom-[max(5.5rem,env(safe-area-inset-bottom))] sm:px-6"
              : "absolute inset-x-0 bottom-4 px-4",
            className,
          )}
        >
          <Button
            type="button"
            size="icon"
            variant="gradient"
            className="pointer-events-auto size-11 rounded-full"
            onClick={scrollToTop}
            aria-label={ariaLabel}
          >
            <ArrowUp className="size-5" aria-hidden />
            <span className="sr-only">{ariaLabel}</span>
          </Button>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );

  if (position === "contained") {
    return button;
  }

  if (!portalReady) {
    return null;
  }

  return createPortal(button, document.body);
}
