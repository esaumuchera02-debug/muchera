import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  clearAccountPresence,
  setAccountPresence,
  useAccountPresence,
} from "@/lib/account-presence";

afterEach(() => {
  cleanup();
  clearAccountPresence();
});

describe("account-wide presence store", () => {
  it("starts with no online accounts", () => {
    const { result } = renderHook(() => useAccountPresence());
    expect(result.current).toEqual({});
  });

  it("publishes online account state to every subscriber", () => {
    const { result: first } = renderHook(() => useAccountPresence());
    const { result: second } = renderHook(() => useAccountPresence());

    act(() => {
      setAccountPresence({
        "client-1": { user_id: "client-1", studio: false },
        "studio-1": { user_id: "studio-1", studio: true },
      });
    });

    expect(first.current).toEqual({
      "client-1": { user_id: "client-1", studio: false },
      "studio-1": { user_id: "studio-1", studio: true },
    });
    expect(second.current).toEqual(first.current);
  });

  it("clears stale online accounts after sign-out or disconnect", () => {
    const { result } = renderHook(() => useAccountPresence());

    act(() => {
      setAccountPresence({
        "studio-1": { user_id: "studio-1", studio: true },
      });
    });
    expect(result.current["studio-1"]?.studio).toBe(true);

    act(() => clearAccountPresence());
    expect(result.current).toEqual({});
  });

  it("replaces stale presence instead of retaining departed accounts", () => {
    const { result } = renderHook(() => useAccountPresence());

    act(() => {
      setAccountPresence({
        "client-1": { user_id: "client-1", studio: false },
      });
    });
    act(() => {
      setAccountPresence({
        "studio-1": { user_id: "studio-1", studio: true },
      });
    });

    expect(result.current).toEqual({
      "studio-1": { user_id: "studio-1", studio: true },
    });
    expect(result.current["client-1"]).toBeUndefined();
  });
});
