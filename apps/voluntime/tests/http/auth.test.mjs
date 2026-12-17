import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  assertError,
  assertKeys,
  assertSession,
  assertUser,
  callApi,
  identity,
  logIn,
  signUp,
  suite,
} from "./client.mjs";

describe("auth / sign up", suite, () => {
  test("local signup is retired", async () => {
    const person = identity("signup");
    const response = await callApi("/auth/user", {
      method: "POST",
      body: {
        username: person.username,
        email: person.email,
        firstName: person.firstName,
        lastName: person.lastName,
      },
    });
    assertError(response, 401, "unauthorized", "Create an account in the auth service.");
  });
});

describe("auth / log in", suite, () => {
  test("password login is retired", async () => {
    const person = await signUp("login");
    const response = await callApi("/auth/login", {
      method: "POST",
      body: { username: person.username, password: person.password },
    });
    assertError(response, 401, "unauthorized", "Sign in through the auth service.");
  });

  test("dev-session issues a refresh-token session locally", async () => {
    const person = await signUp("devsession");
    const session = await logIn(person.username);
    assert.equal(session.user.id, person.user.id);
    assertUser(session.user, person);
  });
});

describe("auth / refresh", suite, () => {
  test("rotates the refresh token and keeps overlapping uses signed in", async () => {
    const person = await signUp("refresh");
    const [first, second] = await Promise.all([
      callApi("/auth/refresh", { method: "POST", body: { refreshToken: person.refreshToken } }),
      callApi("/auth/refresh", { method: "POST", body: { refreshToken: person.refreshToken } }),
    ]);
    assert.equal(first.status, 200);
    assert.equal(second.status, 200);
    assertSession(first.json, person);
    assertSession(second.json, person);
    assert.notEqual(first.json.refreshToken, person.refreshToken);
    assert.notEqual(second.json.refreshToken, person.refreshToken);
    const reused = await callApi("/auth/refresh", {
      method: "POST",
      body: { refreshToken: person.refreshToken },
    });
    assert.equal(reused.status, 200);
    assertSession(reused.json, person);
    const again = await callApi("/auth/refresh", {
      method: "POST",
      body: { refreshToken: first.json.refreshToken },
    });
    assert.equal(again.status, 200);
  });

  test("rejects a missing refresh token", async () => {
    const response = await callApi("/auth/refresh", { method: "POST", body: {} });
    assertError(response, 400, "validation_error", "refreshToken is required.");
  });
});

describe("auth / log out", suite, () => {
  test("revokes the refresh token", async () => {
    const person = await signUp("logout");
    const response = await callApi("/auth/logout", {
      method: "POST",
      token: person.accessToken,
      body: { refreshToken: person.refreshToken },
    });
    assert.equal(response.status, 200);
    assertKeys(response.json, ["ok"]);
    assert.equal(response.json.ok, true);
    const refreshed = await callApi("/auth/refresh", {
      method: "POST",
      body: { refreshToken: person.refreshToken },
    });
    assertError(refreshed, 401, "unauthorized", "Authentication is required.");
  });

  test("requires authentication", async () => {
    const response = await callApi("/auth/logout", { method: "POST", body: { refreshToken: "token" } });
    assertError(response, 401, "unauthorized", "Authentication is required.");
  });
});
