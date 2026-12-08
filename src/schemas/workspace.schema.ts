import { z } from "zod";

export const createWorkspaceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Workspace name must contain at least 2 characters.")
    .max(60, "Workspace name cannot exceed 60 characters."),

  description: z.string().trim().max(500, "Description cannot exceed 500 characters."),
});

export const updateWorkspaceSchema = createWorkspaceSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided.",
  });

export type CreateWorkspaceFormValues = z.infer<typeof createWorkspaceSchema>;

export type UpdateWorkspaceFormValues = z.infer<typeof updateWorkspaceSchema>;
