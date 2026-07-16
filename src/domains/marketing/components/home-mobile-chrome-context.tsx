"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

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
          <div className="sticky top-0 z-40 shrink-0 border-b border-border/60 bg-background/95 px-3 py-1.5 backdrop-blur-sm supports-[backdrop-filter]:bg-background/80 lg:hidden">
            {toolbar}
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

/** Registers a page-owned toolbar into the layout-level mobile chrome slot. */
export function useCatalogMobileToolbarSlot(toolbar: ReactNode | null) {
  const slot = useHomeMobileToolbarSlot();

  useEffect(() => {
    if (!slot) return;
    slot.setToolbar(toolbar);
    return () => slot.setToolbar(null);
  }, [slot, toolbar]);
}
