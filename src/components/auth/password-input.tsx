"use client";

import { useId, useState } from "react";
import { Input, type InputProps } from "@/components/ui/input";

/** Password field with a "Show password" checkbox (accessible and works with autofill). */
export function PasswordInput(props: Omit<InputProps, "type">) {
  const [visible, setVisible] = useState(false);
  const id = useId();
  return (
    <div className="flex flex-col gap-2">
      <Input {...props} type={visible ? "text" : "password"} />
      <label
        htmlFor={id}
        className="flex items-center gap-2 text-sm text-ink-muted"
      >
        <input
          id={id}
          type="checkbox"
          checked={visible}
          onChange={(e) => setVisible(e.target.checked)}
          className="h-4 w-4"
        />
        Show password
      </label>
    </div>
  );
}
