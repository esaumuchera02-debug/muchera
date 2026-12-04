import { contact } from "./site";

/** Short code shown on the project page and quoted in studio conversations. */
export function projectReference(id: string) {
  return id.slice(0, 8);
}

/** WhatsApp link that opens a chat with the studio about one project. */
export function projectChatLink(id: string, title: string) {
  const text = `Hello Muchera, I would like to chat about my project "${title}" (reference ${projectReference(id)}).`;
  return `${contact.whatsapp}?text=${encodeURIComponent(text)}`;
}
