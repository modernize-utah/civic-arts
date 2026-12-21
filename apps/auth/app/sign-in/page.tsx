"use client";

import { Button, GradientBand, Input, Label, Wordmark } from "@mc/ui";
import { useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";

const LOCAL = process.env.NODE_ENV === "development";

export default function SignInPage() {
  return (
    <Suspense>
      <SignInForm />
    </Suspense>
  );
}

type Screen = "sign-in" | "sign-up" | "code";

function SignInForm() {
  const [screen, setScreen] = useState<Screen>(useSearchParams().get("screen") === "signup" ? "sign-up" : "sign-in");
  const [signedIn, setSignedIn] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function post(path: string, body: unknown): Promise<boolean> {
    setBusy(true);
    setMessage("");
    const response = await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const payload = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) setMessage(typeof payload.message === "string" ? payload.message : "Sign-in failed.");
    return response.ok;
  }

  async function finish() {
    const search = window.location.search.replace(/^\?/, "");
    if (search.includes("client_id=")) {
      const continued = await fetch("/api/auth/oauth2/continue", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ postLogin: true, oauth_query: search }),
      });
      const next = await continued.json().catch(() => ({}));
      if (continued.ok && typeof next.url === "string") {
        // OAuth continue may return an absolute authorize URL off this origin.
        window.location.assign(next.url);
        return;
      }
      setMessage("Sign-in could not continue. Try again.");
      return;
    }
    setSignedIn(true);
  }

  const submit = (run: () => Promise<boolean>, then?: () => void) => async (event: FormEvent) => {
    event.preventDefault();
    if (await run()) (then ?? finish)();
  };

  const switchTo = (next: Screen) => {
    setMessage("");
    setCodeSent(false);
    setScreen(next);
  };

  const emailField = (
    <div className="grid gap-2">
      <Label htmlFor="email">Email address</Label>
      <Input id="email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" aria-invalid={message ? true : undefined} aria-describedby={message ? "sign-in-error" : undefined} />
    </div>
  );

  return (
    <>
      <GradientBand />
      <main className="mx-auto grid max-w-md gap-4 px-6 py-10">
        <Wordmark />
        <h1 className="font-heading leading-tight text-h1-sm md:text-h1">{signedIn ? "Signed in" : screen === "sign-up" ? "Create an account" : "Sign in"}</h1>
        <p className="text-sm text-muted-foreground">
          {signedIn ? "You can close this window and return to the app you were using." : "One account for Time Track and Portal."}
          {!signedIn && LOCAL && screen === "code" ? " In local development, email codes are printed in the auth server log." : null}
        </p>

        {!signedIn && screen === "sign-in" ? (
          <form className="grid gap-4" onSubmit={submit(() => post("/api/auth/sign-in/email", { email, password }))}>
            {emailField}
            <div className="grid gap-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" required value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" />
            </div>
            <Button type="submit" disabled={busy}>
              {busy ? "Signing in…" : "Sign in"}
            </Button>
          </form>
        ) : null}

        {!signedIn && screen === "sign-up" ? (
          <form className="grid gap-4" onSubmit={submit(() => post("/api/auth/sign-up/email", { email, password, name: name || email }))}>
            <div className="grid gap-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" />
            </div>
            {emailField}
            <div className="grid gap-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" />
            </div>
            <Button type="submit" disabled={busy}>
              {busy ? "Creating account…" : "Create account"}
            </Button>
          </form>
        ) : null}

        {!signedIn && screen === "code" ? (
          <>
            <form className="grid gap-4" onSubmit={submit(() => post("/api/auth/email-otp/send-verification-otp", { email, type: "sign-in" }), () => setCodeSent(true))}>
              {emailField}
              <Button type="submit" variant={codeSent ? "outline" : undefined} disabled={busy}>
                {codeSent ? "Send a new code" : "Email me a code"}
              </Button>
            </form>
            {codeSent ? (
              <form className="grid gap-4" onSubmit={submit(() => post("/api/auth/sign-in/email-otp", { email, otp: code }))}>
                <p role="status" className="text-sm">
                  We sent a code to {email}.
                </p>
                <div className="grid gap-2">
                  <Label htmlFor="code">Sign-in code</Label>
                  <Input id="code" required value={code} onChange={(event) => setCode(event.target.value)} inputMode="numeric" autoComplete="one-time-code" className="tracking-[0.3em]" />
                </div>
                <Button type="submit" disabled={busy}>
                  {busy ? "Signing in…" : "Sign in with code"}
                </Button>
              </form>
            ) : null}
          </>
        ) : null}

        {message ? (
          <p id="sign-in-error" role="alert" className="border-l-4 border-pink bg-pink/10 px-3 py-2 font-heading font-semibold">
            {message}
          </p>
        ) : null}

        {!signedIn ? (
          <div className="flex flex-wrap gap-x-4">
            {screen !== "sign-in" ? (
              <Button variant="link" className="h-auto px-0" onClick={() => switchTo("sign-in")}>
                Sign in with a password
              </Button>
            ) : null}
            {screen !== "code" ? (
              <Button variant="link" className="h-auto px-0" onClick={() => switchTo("code")}>
                Use an email code
              </Button>
            ) : null}
            {screen !== "sign-up" ? (
              <Button variant="link" className="h-auto px-0" onClick={() => switchTo("sign-up")}>
                Create an account
              </Button>
            ) : null}
          </div>
        ) : null}
      </main>
    </>
  );
}
