"use client";

import { Button, GradientBand, Input, Label, Wordmark } from "@mc/ui";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

export default function SignInPage() {
  return (
    <Suspense>
      <SignInForm />
    </Suspense>
  );
}

function SignInForm() {
  const signup = useSearchParams().get("screen") === "signup";
  const [mode, setMode] = useState<"password" | "code">("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function post(path: string, body: unknown) {
    setBusy(true);
    setMessage("");
    const response = await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const payload = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) {
      setMessage(typeof payload.message === "string" ? payload.message : "Sign-in failed.");
      return false;
    }
    const search = window.location.search.replace(/^\?/, "");
    if (search.includes("client_id=")) {
      const continued = await fetch("/api/auth/oauth2/continue", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ postLogin: true, oauth_query: search }),
      });
      const next = await continued.json().catch(() => ({}));
      if (continued.ok && typeof next.url === "string") {
        window.location.href = next.url;
        return true;
      }
    }
    window.location.href = "/consent";
    return true;
  }

  return (
    <>
      <GradientBand />
      <main className="mx-auto grid max-w-md gap-4 px-6 py-10">
        <Wordmark />
        <h1 className="font-heading text-4xl leading-tight">Sign in</h1>
        <p className="text-sm text-muted-foreground">One account for Voluntime and Portal. Email codes are printed in the auth server log during local development.</p>
        <div className="grid gap-2">
          <Label htmlFor="email">Email address</Label>
          <Input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" />
        </div>
        {mode === "password" ? (
          <>
            <div className="grid gap-2">
              <Label htmlFor="name">Name, for a new account</Label>
              <Input id="name" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" />
            </div>
            {signup ? (
              <Button disabled={busy} onClick={() => post("/api/auth/sign-up/email", { email, password, name: name || email })}>
                Create account
              </Button>
            ) : null}
            <Button variant={signup ? "outline" : undefined} disabled={busy} onClick={() => post("/api/auth/sign-in/email", { email, password })}>
              Sign in
            </Button>
            {signup ? null : (
              <Button variant="outline" disabled={busy} onClick={() => post("/api/auth/sign-up/email", { email, password, name: name || email })}>
                Create account
              </Button>
            )}
          </>
        ) : (
          <>
            <Button variant="outline" disabled={busy} onClick={() => post("/api/auth/email-otp/send-verification-otp", { email, type: "sign-in" })}>
              Email me a code
            </Button>
            <div className="grid gap-2">
              <Label htmlFor="code">Sign-in code</Label>
              <Input id="code" value={code} onChange={(event) => setCode(event.target.value)} inputMode="numeric" className="tracking-[0.3em]" />
            </div>
            <Button disabled={busy} onClick={() => post("/api/auth/sign-in/email-otp", { email, otp: code })}>
              Sign in with code
            </Button>
          </>
        )}
        <Button variant="link" className="h-auto justify-start px-0" onClick={() => setMode(mode === "password" ? "code" : "password")}>
          {mode === "password" ? "Use an email code" : "Use a password"}
        </Button>
        {message ? <p className="border-l-4 border-pink bg-pink/10 px-3 py-2 font-heading font-semibold">{message}</p> : null}
      </main>
    </>
  );
}
