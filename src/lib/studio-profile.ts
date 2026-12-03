import { queryOptions } from "@tanstack/react-query";
import { getStudioProfile } from "./studio-profile.functions";
export { studioProfileDefaults, studioProfileSchema } from "./studio-profile-schema";
export type { StudioProfile } from "./studio-profile-schema";

export const studioProfileQuery = queryOptions({
  queryKey: ["studio-profile"],
  queryFn: () => getStudioProfile(),
  staleTime: 60_000,
});
