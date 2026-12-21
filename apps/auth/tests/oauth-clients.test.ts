// Tests for the OAuth clients the auth app registers in each environment (lib/oauth-clients.ts).
import assert from "node:assert/strict";
import { test } from "node:test";
import { clientsFor } from "../lib/oauth-clients";

const callbacks = (env: string) => clientsFor(env).flatMap((client) => client.redirectUris);

test("every environment registers portal, admin and timetrack once", () => {
  for (const env of ["production", "staging", "local"]) {
    assert.deepEqual(clientsFor(env).map((client) => client.clientId), ["portal", "admin", "timetrack"], env);
  }
});

test("production sends sign-ins back only to the live HTTPS sites", () => {
  for (const uri of callbacks("production")) {
    assert.match(uri, /^https:\/\/(portal|admin|timetrack|voluntime)\.(artsis|civic-arts)\.org\/auth\/callback$/, uri);
  }
});

test("staging uses the .dev sites, and anything else is local", () => {
  for (const uri of callbacks("staging")) assert.match(uri, /^https:\/\/[a-z]+\.civic-arts\.dev\/auth\/callback$/, uri);
  for (const env of ["local", "development", "unknown"]) {
    for (const uri of callbacks(env)) assert.match(uri, /^http:\/\/localhost:\d+\/auth\/callback$/, `${env}: ${uri}`);
  }
});

test("no environment shares a callback with another", () => {
  const production = new Set(callbacks("production"));
  for (const uri of [...callbacks("staging"), ...callbacks("local")]) assert.equal(production.has(uri), false, uri);
});
