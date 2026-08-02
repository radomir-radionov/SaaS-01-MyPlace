"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  ShellMobileHeaderBrandLogo,
  shellMobileHeaderInnerClassName,
} from "@/shared/components/shell-mobile-header";

const HomeMobileChromeContext = createContext<ReactNode | null>(null);

type HomeMobileChromeProviderProps = Readonly<{
  menuSlot: ReactNode;
  children: ReactNode;
}>;

type HomeMobileToolbarContextValue = Readonly<{
  setToolbar: (node: ReactNode | null) => void;
}>;

const HomeMobileToolbarContext = createContext<HomeMobileToolbarContextValue | null>(
  null,
);

const homeMobileChromeOuterClassName =
  "sticky top-0 z-30 flex h-16 shrink-0 items-center border-b border-border bg-card px-3 lg:hidden";

/** Supplies shell menu + a layout-level slot for the home mobile search bar. */
export function HomeMobileChromeProvider({
  menuSlot,
  children,
}: HomeMobileChromeProviderProps) {
  const [toolbar, setToolbar] = useState<ReactNode | null>(null);
  const toolbarContextValue = useMemo(() => ({ setToolbar }), []);

  return (
    <HomeMobileChromeContext.Provider value={menuSlot}>
      <HomeMobileToolbarContext.Provider value={toolbarContextValue}>
        <div className={homeMobileChromeOuterClassName}>
          {toolbar ? (
            <div className="min-w-0 flex-1">{toolbar}</div>
          ) : (
            <div className={shellMobileHeaderInnerClassName}>
              <ShellMobileHeaderBrandLogo />
              <div className="min-w-0 flex-1" aria-hidden />
              {menuSlot ? <div className="shrink-0">{menuSlot}</div> : null}
            </div>
          )}
        </div>
        {children}
      </HomeMobileToolbarContext.Provider>
    </HomeMobileChromeContext.Provider>
  );
}

export function useHomeMobileChromeMenu(): ReactNode | null {
  return useContext(HomeMobileChromeContext);
}

export function useHomeMobileToolbarSlot(): HomeMobileToolbarContextValue | null {
  return useContext(HomeMobileToolbarContext);
}

/**
 * Registers a page-owned toolbar into the layout-level mobile chrome slot.
 * Skips unmount cleanup so sibling route changes keep the previous toolbar
 * until the next page overwrites it — avoids the header disappearing while
 * the next RSC payload suspends.
 */
export function useCatalogMobileToolbarSlot(toolbar: ReactNode | null) {
  const slot = useHomeMobileToolbarSlot();

  useEffect(() => {
    if (!slot) return;
    slot.setToolbar(toolbar);
  }, [slot, toolbar]);
}
