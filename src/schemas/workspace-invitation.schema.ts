import { z } from "zod";

export const createWorkspaceInvitationSchema = z.object({
  email: z
    .string()
    .trim()
    .max(254, "Email address is too long.")
    .email("Please enter a valid email address."),

  role: z.enum(["admin", "member"]),
});

export type CreateWorkspaceInvitationFormValues = z.infer<typeof createWorkspaceInvitationSchema>;
