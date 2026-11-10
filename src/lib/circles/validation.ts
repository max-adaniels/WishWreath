import { z } from "zod";
import { EXPIRY_CHOICES, MAX_USES_CHOICES } from "./invite";

export const circleNameSchema = z
  .string()
  .trim()
  .min(2, "Use at least 2 characters")
  .max(50, "Use 50 characters or fewer");

export const createCircleSchema = z.object({ name: circleNameSchema });

const uuid = z.string().uuid();

export const inviteOptionsSchema = z.object({
  circleId: uuid,
  days: z.coerce
    .number()
    .refine(
      (n) => EXPIRY_CHOICES.some((c) => c.days === n),
      "Choose an expiry",
    ),
  maxUses: z.coerce
    .number()
    .refine(
      (n) => (MAX_USES_CHOICES as readonly number[]).includes(n),
      "Choose how many people can use it",
    ),
});

export const idSchema = uuid;
