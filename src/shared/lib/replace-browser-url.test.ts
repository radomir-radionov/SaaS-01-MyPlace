import { afterEach, describe, expect, it, vi } from "vitest";

import { replaceBrowserUrl } from "@/shared/lib/replace-browser-url";

describe("replaceBrowserUrl", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("preserves the locale prefix in the address bar", () => {
    const replaceState = vi.fn();
    vi.stubGlobal("window", {
      location: { pathname: "/ru", search: "" },
      history: { state: null, replaceState },
      dispatchEvent: vi.fn(),
    });

    replaceBrowserUrl("");

    expect(replaceState).not.toHaveBeenCalled();
  });

  it("updates only the query string on the current pathname", () => {
    const replaceState = vi.fn();
    vi.stubGlobal("window", {
      location: { pathname: "/ru", search: "" },
      history: { state: null, replaceState },
      dispatchEvent: vi.fn(),
    });

    replaceBrowserUrl("kind=services");

    expect(replaceState).toHaveBeenCalledWith(null, "", "/ru?kind=services");
  });
});
