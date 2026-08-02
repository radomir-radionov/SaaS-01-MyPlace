export type AuthSessionBroadcastMessage = Readonly<{
  type: "session-changed" | "signed-out";
  originTabId: string;
  at: number;
}>;

const CHANNEL_NAME = "myplace-auth-session";
const STORAGE_KEY = "myplace-auth-session";

let tabId: string | null = null;

function getTabId(): string {
  if (tabId == null) {
    tabId =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `tab-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
  return tabId;
}

function postAuthSessionMessage(
  type: AuthSessionBroadcastMessage["type"],
): void {
  if (typeof window === "undefined") return;

  const message: AuthSessionBroadcastMessage = {
    type,
    originTabId: getTabId(),
    at: Date.now(),
  };

  try {
    const channel = new BroadcastChannel(CHANNEL_NAME);
    channel.postMessage(message);
    channel.close();
  } catch {
    // Safari private mode / older browsers — storage event reaches other tabs only.
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(message));
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }
}

/** Notify other tabs that cookies/session changed (sign-in, sign-up). */
export function broadcastAuthSessionChanged(): void {
  postAuthSessionMessage("session-changed");
}

/** Notify other tabs that the user signed out in this tab. */
export function broadcastAuthSignedOut(): void {
  postAuthSessionMessage("signed-out");
}

export function subscribeAuthSessionBroadcast(
  listener: (message: AuthSessionBroadcastMessage) => void,
): () => void {
  if (typeof window === "undefined") {
    return () => undefined;
  }

  const localTabId = getTabId();
  let channel: BroadcastChannel | null = null;

  const handleMessage = (message: AuthSessionBroadcastMessage) => {
    if (message.originTabId === localTabId) return;
    listener(message);
  };

  try {
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = (event: MessageEvent<AuthSessionBroadcastMessage>) => {
      if (!event.data || typeof event.data.type !== "string") return;
      handleMessage(event.data);
    };
  } catch {
    channel = null;
  }

  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY || !event.newValue) return;
    try {
      const parsed = JSON.parse(event.newValue) as AuthSessionBroadcastMessage;
      handleMessage(parsed);
    } catch {
      // ignore
    }
  };
  window.addEventListener("storage", onStorage);

  return () => {
    if (channel) {
      channel.close();
    }
    window.removeEventListener("storage", onStorage);
  };
}
