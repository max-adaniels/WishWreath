import { z } from "zod";
import { emailSchema, nameSchema, passwordSchema } from "@/lib/auth/validation";

export const updateNameSchema = z.object({ name: nameSchema });

export const changeEmailSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password"),
});

export const changePasswordSchema = z
  .object({
    current: z.string().min(1, "Enter your current password"),
    password: passwordSchema,
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, {
    path: ["confirm"],
    message: "The passwords do not match",
  })
  .refine((v) => v.password !== v.current, {
    path: ["password"],
    message: "Choose a different password from your current one",
  });

export const deleteAccountSchema = z.object({
  password: z.string().min(1, "Enter your password to confirm"),
});
