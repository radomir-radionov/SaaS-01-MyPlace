import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

import { URL_SYNC_EVENT } from "@/shared/lib/replace-browser-url";

/** Client URL params that stay in sync after `replaceBrowserUrl` (no RSC navigation). */
export function useSyncedSearchParams(): URLSearchParams {
  const nextSearchParams = useSearchParams();
  const [clientParams, setClientParams] = useState<URLSearchParams | null>(null);

  useEffect(() => {
    const sync = () => {
      setClientParams(new URLSearchParams(window.location.search));
    };

    sync();
    window.addEventListener("popstate", sync);
    window.addEventListener(URL_SYNC_EVENT, sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener(URL_SYNC_EVENT, sync);
    };
  }, []);

  if (clientParams) return clientParams;
  return new URLSearchParams(nextSearchParams.toString());
}
