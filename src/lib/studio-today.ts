export type TodayKind = "task" | "message" | "enquiry" | "project" | "order" | "support";
export type TodayItem = {
  key: string;
  kind: TodayKind;
  id: string;
  title: string;
  detail: string;
  /** Lower comes first. */
  rank: 0 | 1 | 2;
  late: boolean;
  since: string;
};

export type TodaySources = {
  tasks: { id: string; title: string; status: string; due_at: string | null; created_at: string }[];
  enquiries: { id: string; customer_name: string; service_name: string; status: string; created_at: string }[];
  projects: { id: string; title: string; contact_name: string; user_id: string; status: string; progress_note: string | null; created_at: string }[];
  messages: { project_id: string; sender_id: string; created_at: string; deleted_at: string | null }[];
  orders: { id: string; order_number: string; customer_name: string; status: string; preferred_date: string | null; paid_at: string | null; created_at: string }[];
  tickets: { id: string; subject: string; client_email: string; status: string; created_at: string }[];
};

/** A client waiting longer than this for a reply counts as late. */
const REPLY_WINDOW_MS = 24 * 60 * 60 * 1000;
const nairobiDay = (value: string | number) =>
  new Date(value).toLocaleDateString("en-CA", { timeZone: "Africa/Nairobi" });

/** Everything the studio owes someone today, derived from live records so finished work drops off. */
export function buildTodayList(sources: TodaySources, now = Date.now()): TodayItem[] {
  const today = nairobiDay(now);
  const items: TodayItem[] = [];
  const add = (kind: TodayKind, id: string, title: string, detail: string, since: string, late: boolean, dueToday = true) =>
    items.push({ key: `${kind}-${id}`, kind, id, title, detail, since, late, rank: late ? 0 : dueToday ? 1 : 2 });
  const waitingTooLong = (since: string) => now - new Date(since).getTime() > REPLY_WINDOW_MS;

  for (const task of sources.tasks) {
    if (task.status === "done") continue;
    const due = task.due_at;
    // Tasks due on a later day stay in the Tasks tab. Undated ones are listed so they are not lost.
    if (due && nairobiDay(due) > today) continue;
    const late = !!due && new Date(due).getTime() < now;
    add("task", task.id, task.title, due ? (late ? "Task past its deadline" : "Task due today") : "Task with no date", due ?? task.created_at, late, !!due);
  }

  const latest = new Map<string, TodaySources["messages"][number]>();
  for (const message of sources.messages) {
    if (message.deleted_at) continue;
    const current = latest.get(message.project_id);
    if (!current || message.created_at > current.created_at) latest.set(message.project_id, message);
  }
  for (const project of sources.projects) {
    const message = latest.get(project.id);
    if (message && message.sender_id === project.user_id) {
      add("message", project.id, `Reply to ${project.contact_name}`, project.title, message.created_at, waitingTooLong(message.created_at));
    } else if (["submitted", "reviewing"].includes(project.status) && !project.progress_note?.trim()) {
      add("project", project.id, `Respond to ${project.contact_name}'s brief`, project.title, project.created_at, waitingTooLong(project.created_at));
    }
  }

  for (const enquiry of sources.enquiries) {
    if (enquiry.status !== "new") continue;
    add("enquiry", enquiry.id, `Reply to ${enquiry.customer_name}`, `New enquiry: ${enquiry.service_name}`, enquiry.created_at, waitingTooLong(enquiry.created_at));
  }

  const orderStep: Record<string, string> = { paid: "Start", processing: "Finish", ready: "Hand over" };
  for (const order of sources.orders) {
    const step = orderStep[order.status];
    if (!step) continue;
    const wanted = order.preferred_date?.slice(0, 10);
    add("order", order.id, `${step} order ${order.order_number}`, wanted ? `${order.customer_name} · wanted ${wanted}` : order.customer_name, order.paid_at ?? order.created_at, !!wanted && wanted < today, !wanted || wanted <= today);
  }

  for (const ticket of sources.tickets) {
    if (!["open", "in_progress"].includes(ticket.status)) continue;
    add("support", ticket.id, `Support: ${ticket.subject}`, ticket.client_email, ticket.created_at, waitingTooLong(ticket.created_at));
  }

  return items.sort((a, b) => a.rank - b.rank || new Date(a.since).getTime() - new Date(b.since).getTime());
}
