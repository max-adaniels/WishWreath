/** Result a server action hands back to its form. Passwords are never echoed back. */
export type FormState =
  | {
      error?: string;
      message?: string;
      fieldErrors?: Record<string, string>;
      values?: Record<string, string>;
    }
  | undefined;
