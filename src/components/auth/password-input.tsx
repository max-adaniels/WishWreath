"use client";

import { useId, useState } from "react";
import { Input, type InputProps } from "@/components/ui/input";

type PasswordInputProps = Omit<InputProps, "type"> & {
  /** Set to false when the parent shows one shared "Show password" checkbox (see SignUpForm). */
  showToggle?: boolean;
  /** Used with showToggle={false}: the parent decides whether the text is visible. */
  visible?: boolean;
};

/** Password field with a "Show password" checkbox (accessible and works with autofill). */
export function PasswordInput({
  showToggle = true,
  visible: forcedVisible,
  ...props
}: PasswordInputProps) {
  const [ownVisible, setOwnVisible] = useState(false);
  const id = useId();
  const visible = showToggle ? ownVisible : Boolean(forcedVisible);
  return (
    <div className="flex flex-col gap-2">
      <Input {...props} type={visible ? "text" : "password"} />
      {showToggle && (
        <label
          htmlFor={id}
          className="flex items-center gap-2 text-sm text-ink-muted"
        >
          <input
            id={id}
            type="checkbox"
            checked={ownVisible}
            onChange={(e) => setOwnVisible(e.target.checked)}
            className="h-4 w-4"
          />
          Show password
        </label>
      )}
    </div>
  );
}
