"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { shellMobileHeaderOuterClassName } from "@/shared/components/shell-mobile-header";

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
        {toolbar ? (
          <div className={shellMobileHeaderOuterClassName}>
            <div className="min-w-0 flex-1">{toolbar}</div>
          </div>
        ) : null}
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
 * Skips unmount cleanup so sibling route changes (e.g. /following → /favorites)
 * keep the previous toolbar until the next page overwrites it — avoids header
 * disappearing while the next RSC payload suspends.
 */
export function useCatalogMobileToolbarSlot(toolbar: ReactNode | null) {
  const slot = useHomeMobileToolbarSlot();

  useEffect(() => {
    if (!slot) return;
    slot.setToolbar(toolbar);
  }, [slot, toolbar]);
}
