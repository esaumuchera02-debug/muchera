import { z } from "zod";

export const studioProfileSchema = z.object({
  email: z.string().trim().email("Enter a valid studio email.").max(254),
  phone: z.string().trim().regex(/^\+?[\d\s()\-]{7,30}$/, "Enter a valid phone number."),
  whatsapp_number: z.string().trim().regex(/^[0-9]{7,15}$/, "Use 7–15 digits, including the country code."),
  location: z.string().trim().min(2).max(300),
  hours: z.string().trim().min(2).max(1000),
  delivery_zones: z.array(z.string().trim().min(1).max(100)).max(30),
});

export type StudioProfile = z.infer<typeof studioProfileSchema>;

export const studioProfileDefaults: StudioProfile = {
  email: "mucheramodani@outlook.com",
  phone: "+254 769 938 095",
  whatsapp_number: "254769938095",
  location: "Ngara, Nairobi, Kenya",
  hours: "Monday–Saturday, 8am–6pm; Sunday closed",
  delivery_zones: ["All Nairobi — delivery fee confirmed per order"],
};
