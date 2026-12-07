"use client";

import { useFormStatus } from "react-dom";

// Sign-in email field. "username" is the autocomplete value browsers and password managers
// look for on sign-in forms, even when the username is an email address.
export function EmailInput() {
  const { pending } = useFormStatus();
  return (
    <>
      <label htmlFor="email">Email</label>
      <input
        id="email"
        name="email"
        type="email"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        required
        autoFocus
        readOnly={pending}
        aria-busy={pending}
        aria-describedby="email-hint"
        onKeyDown={(e) => {
          // Enter always sends the form, even when an autofill or password-manager overlay
          // would otherwise keep the keypress. Skipped while sending or mid-composition.
          if (e.key !== "Enter" || e.nativeEvent.isComposing || pending) return;
          e.preventDefault();
          const form = e.currentTarget.form;
          if (form?.reportValidity()) form.requestSubmit();
        }}
      />
      <p id="email-hint" className="hint">
        We will email you a 6-digit code. There is no password.
      </p>
    </>
  );
}
