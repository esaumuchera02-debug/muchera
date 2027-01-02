import { describe, expect, it } from "vitest";
import { buildTodayList, type TodaySources } from "@/lib/studio-today";

const now = new Date("2027-01-02T09:00:00Z").getTime();
const empty: TodaySources = { tasks: [], enquiries: [], projects: [], messages: [], orders: [], tickets: [] };
const project = { id: "p", title: "Flyers", contact_name: "Asha", user_id: "client", status: "in_progress", progress_note: "Started", created_at: "2026-12-01T00:00:00Z" };
const message = (sender_id: string, created_at: string) => ({ project_id: "p", sender_id, created_at, deleted_at: null });

describe("buildTodayList", () => {
  it("asks for a reply only while the client spoke last", () => {
    const client = message("client", "2027-01-02T08:00:00Z");
    expect(buildTodayList({ ...empty, projects: [project], messages: [client] }, now)).toHaveLength(1);
    expect(buildTodayList({ ...empty, projects: [project], messages: [client, message("studio", "2027-01-02T08:30:00Z")] }, now)).toHaveLength(0);
  });

  it("puts late work first and leaves out future and finished tasks", () => {
    const task = (id: string, due_at: string, status = "todo") => ({ id, title: id, status, due_at, created_at: due_at });
    const list = buildTodayList({ ...empty, tasks: [task("later", "2027-01-05T14:00:00Z"), task("today", "2027-01-02T14:00:00Z"), task("late", "2027-01-01T14:00:00Z"), task("done", "2027-01-01T14:00:00Z", "done")] }, now);
    expect(list.map(item => item.id)).toEqual(["late", "today"]);
  });

  it("drops an order once it is completed", () => {
    const order = { id: "o", order_number: "MO-1", customer_name: "Asha", status: "completed", preferred_date: "2027-01-01", paid_at: null, created_at: "2026-12-30T00:00:00Z" };
    expect(buildTodayList({ ...empty, orders: [order] }, now)).toHaveLength(0);
    expect(buildTodayList({ ...empty, orders: [{ ...order, status: "paid" }] }, now)[0]?.late).toBe(true);
  });
});
