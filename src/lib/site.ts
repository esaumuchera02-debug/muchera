export const services = [
  { slug: "design", name: "Design Studio", short: "Graphic Design", desc: "Brand identities, editorial layouts and visual systems built to be remembered." },
  { slug: "print", name: "Print Studio", short: "Professional Printing", desc: "Precision printing on premium stocks — from business cards to large format." },
  { slug: "motion", name: "Motion Studio", short: "Video & Motion", desc: "Video editing, motion graphics and content that moves people to act." },
] as const;

export const navLinks = [
  { to: "/", label: "Home" },
  { to: "/services", label: "Services" },
  { to: "/work", label: "Our Work" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
] as const;

export const contact = {
  email: "hello@mucheraorigin.com",
  phone: "+254 700 000 000",
  location: "Nairobi, Kenya",
};
