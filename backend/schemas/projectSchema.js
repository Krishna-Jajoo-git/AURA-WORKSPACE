import z from 'zod';

const httpUrlSchema = z
  .string()
  .trim()
  .url({ message: 'Must be a valid URL' })
  .max(500, { message: 'URL must be at most 500 characters' })
  .refine((val) => /^https?:\/\//i.test(val), {
    message: 'URL must start with http:// or https://',
  });

/**
 * Validate incoming payload when registering a new project in the inventory.
 */
export const createProjectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { message: 'Project name must be at least 2 characters long' })
    .max(100, { message: 'Project name must be at most 100 characters' }),
  description: z
    .string()
    .trim()
    .max(500, { message: 'Description must be at most 500 characters' })
    .optional()
    .default(''),
  baseUrl: httpUrlSchema,
  mcpUrl: httpUrlSchema.optional(),
});
