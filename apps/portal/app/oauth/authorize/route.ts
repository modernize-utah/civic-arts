import { NextResponse } from "next/server";
import { callProcedure, currentActorId, ProcedureError } from "@/lib/data/client";

export const dynamic = "force-dynamic";

// The service sends the browser here. A missing session is sent to the email-code
// screen by proxy.ts, then brought back. The code itself is issued on approve.

function confirmUrl(request: Request, error?: string): URL {
  const incoming = new URL(request.url);
  const confirm = new URL("/oauth/confirm", incoming);
  incoming.searchParams.forEach((value, key) => confirm.searchParams.set(key, value));
  if (error) confirm.searchParams.set("error", error);
  return confirm;
}

function callbackWith(redirectUri: string, params: Record<string, string>): string {
  const dest = new URL(redirectUri);
  for (const [key, value] of Object.entries(params)) dest.searchParams.set(key, value);
  return dest.toString();
}

function oauthMessage(error: unknown): string {
  return error instanceof ProcedureError ? error.message : error instanceof Error ? error.message : "";
}

async function issue(request: Request, fields: URLSearchParams): Promise<NextResponse> {
  const clientId = fields.get("client_id") ?? "";
  const redirectUri = fields.get("redirect_uri") ?? "";
  const scope = fields.get("scope") ?? "";
  const state = fields.get("state") ?? "";
  const challenge = fields.get("code_challenge") ?? "";
  const method = fields.get("code_challenge_method") ?? "";
  const responseType = fields.get("response_type") ?? "";

  if (responseType !== "code" || method !== "S256" || !state || state.length > 512) {
    return NextResponse.redirect(confirmUrl(request, "invalid_request"));
  }

  try {
    const data = await callProcedure(await currentActorId(), "create_service_authorization_code", {
      p_client_id: clientId,
      p_redirect_uri: redirectUri,
      p_scope: scope,
      p_code_challenge: challenge,
    });
    return NextResponse.redirect(callbackWith(redirectUri, { code: String(data), state }));
  } catch (error) {
    const message = oauthMessage(error);
    if (/invalid_redirect|invalid_client/.test(message)) {
      return NextResponse.redirect(confirmUrl(request, message.includes("invalid_client") ? "invalid_client" : "invalid_redirect"));
    }
    return NextResponse.redirect(confirmUrl(request, "invalid_request"));
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const fields = url.searchParams;
  const state = fields.get("state") ?? "";
  if (fields.get("response_type") !== "code" || fields.get("code_challenge_method") !== "S256" || !state || state.length > 512) {
    return NextResponse.redirect(confirmUrl(request, "invalid_request"));
  }
  try {
    const data = await callProcedure(await currentActorId(), "service_authorize_context", {
      p_client_id: fields.get("client_id") ?? "",
      p_redirect_uri: fields.get("redirect_uri") ?? "",
      p_scope: fields.get("scope") ?? "",
      p_code_challenge: fields.get("code_challenge") ?? "",
    });
    if (!data) return NextResponse.redirect(confirmUrl(request, "invalid_request"));
    const context = data as { skip_confirmation?: boolean };
    if (context.skip_confirmation && fields.get("state")) return issue(request, fields);
    return NextResponse.redirect(confirmUrl(request));
  } catch (error) {
    const message = oauthMessage(error);
    const code = /invalid_client/.test(message)
      ? "invalid_client"
      : /invalid_redirect/.test(message)
        ? "invalid_redirect"
        : "invalid_request";
    return NextResponse.redirect(confirmUrl(request, code));
  }
}

export async function POST(request: Request) {
  const form = await request.formData();
  const fields = new URLSearchParams();
  for (const [key, value] of form.entries()) if (typeof value === "string") fields.set(key, value);
  if (fields.get("decision") === "deny") {
    const redirectUri = fields.get("redirect_uri") ?? "";
    const state = fields.get("state") ?? "";
    try {
      await callProcedure(await currentActorId(), "service_authorize_context", {
        p_client_id: fields.get("client_id") ?? "",
        p_redirect_uri: redirectUri,
        p_scope: fields.get("scope") ?? "",
        p_code_challenge: fields.get("code_challenge") ?? "",
      });
    } catch (error) {
      return NextResponse.redirect(confirmUrl(request, /invalid_client/.test(oauthMessage(error)) ? "invalid_client" : "invalid_redirect"));
    }
    return NextResponse.redirect(callbackWith(redirectUri, { error: "access_denied", state }));
  }
  return issue(request, fields);
}
