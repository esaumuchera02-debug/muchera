export const services = [
  { slug: "design", to: "/services/design", name: "Design Studio", short: "Graphic Design", desc: "Brand identities, editorial layouts and visual systems built to be remembered." },
  { slug: "print", to: "/services/printing", name: "Print Studio", short: "Professional Printing", desc: "Precision printing on premium stocks — from business cards to large format." },
  { slug: "motion", to: "/services/motion", name: "Motion Studio", short: "Video & Motion", desc: "Video editing, motion graphics and content that moves people to act." },
] as const;

export const navLinks = [
  { to: "/", label: "Home" },
  { to: "/services/printing", label: "Print" },
  { to: "/services/motion", label: "Motion" },
  { to: "/services/design", label: "Design" },
  { to: "/work", label: "Our Work" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
  { to: "/projects", label: "Client Portal" },
] as const;

export const contact = {
  email: "mucheramodani@outlook.com",
  phone: "+254 769 938 095",
  whatsapp: "https://wa.me/254769938095",
  location: "Ngara, Nairobi, Kenya",
};
