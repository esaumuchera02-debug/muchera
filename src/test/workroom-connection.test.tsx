import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProjectWorkroom } from "@/components/site/ProjectWorkroom";

const live = vi.hoisted(() => ({ listeners: [] as Array<(status: string) => void>, hold: false, rows: [] as unknown[] }));

vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn(), Link: () => null }));
vi.mock(import("@tanstack/react-start"), async importOriginal => ({ ...(await importOriginal()), useServerFn: (() => vi.fn()) as never }));
vi.mock("@/lib/project-meetings.functions", () => ({ createZoomProjectMeeting: vi.fn() }));
vi.mock("@/lib/projects.functions", () => ({ sendProjectMessage: vi.fn(), notifyProjectMessage: vi.fn(), updateProject: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => {
  const query = (table: string) => {
    const result = () => table === "project_messages" && live.hold ? new Promise(() => {}) : Promise.resolve({ data: table === "project_messages" ? live.rows : [], error: null });
    const builder: object = new Proxy({}, { get: (_, key) => key === "then" ? (a: never, b: never) => result().then(a, b) : () => builder });
    return builder;
  };
  const channel = () => {
    const self = { on: () => self, subscribe: (listener: (status: string) => void) => { live.listeners.push(listener); return self; }, track: vi.fn(), send: vi.fn(), presenceState: () => ({}) };
    return self;
  };
  return { supabase: { from: query, channel, removeChannel: () => Promise.resolve("ok"), auth: { getSession: () => Promise.resolve({ data: { session: { user: { id: "me" } } }, error: null }), onAuthStateChange: vi.fn() } } };
});

const open = (projectId: string) => render(<QueryClientProvider client={new QueryClient()}><ProjectWorkroom projectId={projectId} studio={false} inbox /></QueryClientProvider>);
const wait = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const notice = () => screen.queryByText(/live updates|You’re offline/i);

describe("workroom connection notice and recent chats", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
    window.HTMLElement.prototype.scrollIntoView = vi.fn();
    window.HTMLElement.prototype.scrollTo = vi.fn();
    live.listeners.length = 0; live.hold = false; live.rows = [];
  });
  afterEach(() => { cleanup(); vi.useRealTimers(); });

  it("stays quiet during a normal handshake and never blames the internet while online", async () => {
    open("a");
    await wait(1500);
    expect(notice()).toBeNull();
    await act(async () => live.listeners[0]!("SUBSCRIBED"));
    await act(async () => live.listeners[0]!("CLOSED"));
    expect(notice()).toBeNull();
    await wait(3100);
    expect(notice()?.textContent).toMatch(/connecting/i);
    expect(screen.queryByText(/Check your internet/)).toBeNull();
    expect(live.listeners.length).toBe(2);
  });

  it("shows a reopened chat from memory while it refreshes", async () => {
    live.rows = [{ id: "m1", project_id: "b", sender_id: "them", body: "Proof is ready", created_at: "2027-01-01T08:00:00Z" }];
    const first = open("b");
    await wait(100);
    expect(screen.getByText("Proof is ready")).toBeTruthy();
    first.unmount();
    live.hold = true;
    open("b");
    await wait(100);
    expect(screen.getByText("Proof is ready")).toBeTruthy();
  });
});
