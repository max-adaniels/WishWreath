import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

const subscribe = vi.fn();
const removeChannel = vi.fn();
let onCallback: (() => void) | undefined;
const on = vi.fn((_type: string, _filter: unknown, cb: () => void) => {
  onCallback = cb;
  return { subscribe };
});
const channel = vi.fn((...args: string[]) => ({ on, args }));
vi.mock("@/lib/supabase/client", () => ({
  createBrowserSupabase: () => ({ channel, removeChannel }),
}));

import { LiveRefresh } from "./live-refresh";

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  subscribe.mockReturnValue({ id: "ch" });
});
afterEach(() => vi.useRealTimers());

describe("LiveRefresh", () => {
  it("listens only to new activity rows of this circle, never to purchases", () => {
    render(<LiveRefresh circleId="c1" />);
    expect(on).toHaveBeenCalledTimes(1);
    const [type, filter] = on.mock.calls[0] as unknown as [
      string,
      Record<string, string>,
    ];
    expect(type).toBe("postgres_changes");
    expect(filter).toEqual({
      event: "INSERT",
      schema: "public",
      table: "activity",
      filter: "circle_id=eq.c1",
    });
    expect(JSON.stringify(on.mock.calls)).not.toContain("purchases");
  });

  it("refreshes the page once when several changes arrive together", () => {
    render(<LiveRefresh circleId="c1" />);
    onCallback?.();
    onCallback?.();
    onCallback?.();
    expect(refresh).not.toHaveBeenCalled();
    vi.advanceTimersByTime(300);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("stops listening and cancels a pending refresh when it goes away", () => {
    const { unmount } = render(<LiveRefresh circleId="c1" />);
    onCallback?.();
    unmount();
    expect(removeChannel).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1000);
    expect(refresh).not.toHaveBeenCalled();
  });
});
