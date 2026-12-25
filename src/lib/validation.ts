import { z } from 'zod';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_PATTERN.test(email.trim());
}

export function parseEmailList(input: string | string[] | undefined): string[] {
  if (!input) return [];
  const rawList = Array.isArray(input) ? input : input.split(/[,;\n]+/);
  return Array.from(
    new Set(
      rawList
        .map((email) => email.trim().toLowerCase())
        .filter((email) => email.length > 0 && isValidEmail(email))
    )
  );
}

export const contactPayloadSchema = z.object({
  senderName: z
    .string()
    .trim()
    .min(1, 'Please enter your name.')
    .max(120, 'Name must be 120 characters or fewer.'),
  senderEmail: z
    .string()
    .trim()
    .max(160, 'Email must be 160 characters or fewer.')
    .refine(isValidEmail, 'Please enter a valid email address.'),
  organizationName: z
    .string()
    .trim()
    .max(120)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : 'NovaMed Devices')),
  subject: z
    .string()
    .trim()
    .max(180)
    .optional()
    .transform((value) => value ?? ''),
  message: z
    .string()
    .trim()
    .min(4, 'Please enter a message.')
    .max(4000, 'Message must be 4000 characters or fewer.'),
  itemRef: z
    .string()
    .trim()
    .max(180)
    .optional()
    .transform((value) => value ?? ''),
  ccEmails: z.union([z.string(), z.array(z.string())]).optional(),
});

export type ContactPayloadInput = z.input<typeof contactPayloadSchema>;
export type ContactPayloadValidated = z.output<typeof contactPayloadSchema>;
