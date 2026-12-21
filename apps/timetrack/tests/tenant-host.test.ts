import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  classifyTenantHost,
  displayAppOrigin,
  isValidTenantSlug,
  resolveRequestTenantSlug,
  tenantAddress,
  tenantOrigin,
} from "../src/lib/portal";

describe("classifyTenantHost", () => {
  test("production APP_HOST=timetrack.app classifies tenant subdomains and reserves staging", () => {
    assert.equal(classifyTenantHost("timetrack.app", "timetrack.app"), null);
    assert.equal(classifyTenantHost("www.timetrack.app", "timetrack.app"), null);
    assert.equal(classifyTenantHost("caswj.timetrack.app", "timetrack.app"), "caswj");
    assert.equal(classifyTenantHost("CASWJ.TIMETRACK.APP:443", "timetrack.app"), "caswj");
    assert.equal(classifyTenantHost("staging.timetrack.app", "timetrack.app"), null);
    assert.equal(classifyTenantHost("admin.timetrack.app", "timetrack.app"), null);
    assert.equal(classifyTenantHost("caswj.staging.timetrack.app", "timetrack.app"), null);
    assert.equal(classifyTenantHost("preview-123.vercel.app", "timetrack.app"), null);
    assert.equal(classifyTenantHost("clocked-in.baddley.us", "timetrack.app"), null);
  });

  test("staging APP_HOST=staging.timetrack.app classifies caswj.staging.timetrack.app and ignores caswj.timetrack.app", () => {
    assert.equal(classifyTenantHost("staging.timetrack.app", "staging.timetrack.app"), null);
    assert.equal(classifyTenantHost("www.staging.timetrack.app", "staging.timetrack.app"), null);
    assert.equal(classifyTenantHost("caswj.staging.timetrack.app", "staging.timetrack.app"), "caswj");
    assert.equal(classifyTenantHost("caswj.timetrack.app", "staging.timetrack.app"), null);
    assert.equal(classifyTenantHost("api.staging.timetrack.app", "staging.timetrack.app"), null);
  });

  test("production artsis.org keeps civic-arts.org tenant hosts", () => {
    assert.equal(classifyTenantHost("timetrack.artsis.org", "timetrack.artsis.org"), null);
    assert.equal(classifyTenantHost("timetrack.civic-arts.org", "timetrack.artsis.org"), null);
    assert.equal(classifyTenantHost("caswj.timetrack.artsis.org", "timetrack.artsis.org"), "caswj");
    assert.equal(classifyTenantHost("caswj.timetrack.civic-arts.org", "timetrack.artsis.org"), "caswj");
    assert.equal(classifyTenantHost("voluntime.artsis.org", "timetrack.artsis.org"), null);
    assert.equal(classifyTenantHost("caswj.voluntime.artsis.org", "timetrack.artsis.org"), "caswj");
    assert.equal(classifyTenantHost("caswj.voluntime.civic-arts.org", "timetrack.artsis.org"), "caswj");
    assert.equal(classifyTenantHost("caswj.timetrack.app", "timetrack.artsis.org"), null);
  });

  test("local APP_HOST=localhost and unset APP_HOST", () => {
    assert.equal(classifyTenantHost("localhost:3025", "localhost"), null);
    assert.equal(classifyTenantHost("127.0.0.1:3025", "localhost"), null);
    assert.equal(classifyTenantHost("caswj.localhost:3025", "localhost"), "caswj");
    assert.equal(classifyTenantHost("caswj.timetrack.app", undefined), null);
    assert.equal(classifyTenantHost("caswj.timetrack.app", ""), null);
  });

  test("slug validation and tenantOrigin", () => {
    assert.equal(isValidTenantSlug("caswj"), true);
    assert.equal(isValidTenantSlug("west-jordan-1"), true);
    assert.equal(isValidTenantSlug("a"), true);
    assert.equal(isValidTenantSlug("-caswj"), false);
    assert.equal(isValidTenantSlug("caswj-"), false);
    assert.equal(isValidTenantSlug("staging"), false);
    assert.equal(isValidTenantSlug("www"), false);
    assert.equal(isValidTenantSlug("bad_slug"), false);

    assert.equal(
      tenantOrigin("caswj", "https://timetrack.app", "timetrack.app"),
      "https://caswj.timetrack.app",
    );
    assert.equal(
      tenantOrigin("caswj", "https://staging.timetrack.app", "staging.timetrack.app"),
      "https://caswj.staging.timetrack.app",
    );
    assert.equal(
      tenantOrigin("caswj", "http://localhost:3025", ""),
      "http://caswj.localhost:3025",
    );
    assert.equal(
      tenantOrigin(null, "https://timetrack.app", "timetrack.app"),
      "https://timetrack.app",
    );
  });

  test("displayAppOrigin uses APP_HOST, then the current host, then APP_URL", () => {
    assert.equal(
      displayAppOrigin({
        configuredAppHost: "timetrack.app",
        configuredAppUrl: "https://timetrack.app",
        requestHost: "localhost:3025",
        requestProtocol: "http",
      }),
      "https://timetrack.app",
    );
    assert.equal(
      tenantAddress(
        displayAppOrigin({
          configuredAppHost: "staging.timetrack.app",
          configuredAppUrl: "https://staging.timetrack.app",
          requestHost: "caswj.staging.timetrack.app",
          requestProtocol: "https",
        }),
        "caswj",
      ),
      "https://caswj.staging.timetrack.app",
    );
    assert.equal(
      tenantAddress(
        displayAppOrigin({
          configuredAppHost: "",
          configuredAppUrl: "http://localhost:3025",
          requestHost: "localhost:3025",
        }),
        "CASWJ",
      ),
      "http://caswj.localhost:3025",
    );
    assert.equal(
      displayAppOrigin({
        configuredAppHost: null,
        configuredAppUrl: null,
        requestHost: "caswj.localhost:3025",
        requestProtocol: "http",
      }),
      "http://localhost:3025",
    );
    assert.equal(
      tenantAddress(
        displayAppOrigin({
          configuredAppHost: undefined,
          configuredAppUrl: undefined,
          requestHost: "staging.timetrack.app, internal",
          requestProtocol: "https",
        }),
        "caswj",
      ),
      "https://caswj.staging.timetrack.app",
    );
    assert.equal(
      displayAppOrigin({
        configuredAppHost: "",
        configuredAppUrl: "https://staging.timetrack.app/app",
        requestHost: null,
      }),
      "https://staging.timetrack.app",
    );
    assert.equal(
      displayAppOrigin({
        configuredAppHost: "localhost",
        configuredAppUrl: "http://localhost:3025",
        requestHost: "127.0.0.1:9999",
      }),
      "http://localhost:3025",
    );
    assert.equal(tenantAddress("https://timetrack.app", null), "https://timetrack.app");
  });

  test("resolveRequestTenantSlug resolves Host/X-Forwarded-Host; local pins use {slug}.localhost", () => {
    assert.equal(resolveRequestTenantSlug(new Headers({ host: "caswj.timetrack.app" }), "timetrack.app"), "caswj");
    assert.equal(resolveRequestTenantSlug(new Headers({ host: "timetrack.app" }), "timetrack.app"), null);

    const stagingForwardedHeaders = new Headers({
      host: "internal.vercel.app",
      "x-forwarded-host": "caswj.staging.timetrack.app",
    });
    assert.equal(resolveRequestTenantSlug(stagingForwardedHeaders, "staging.timetrack.app"), "caswj");

    assert.equal(resolveRequestTenantSlug(new Headers({ host: "caswj.localhost:3025" }), ""), "caswj");
    assert.equal(resolveRequestTenantSlug(new Headers({ host: "127.0.0.1:3025" }), ""), null);
    assert.equal(resolveRequestTenantSlug(new Headers({ host: "caswj.localhost:3025" }), "", "http://localhost:3025"), "caswj");

    const stagingWithoutAppHost = new Headers({
      host: "internal.vercel.app",
      "x-forwarded-host": "caswj.staging.timetrack.app, clocked-in.vercel.app",
    });
    assert.equal(
      resolveRequestTenantSlug(stagingWithoutAppHost, "", "https://staging.timetrack.app"),
      "caswj",
    );
    assert.equal(
      resolveRequestTenantSlug(new Headers({ host: "caswj.timetrack.app" }), "", "https://timetrack.app"),
      "caswj",
    );
    assert.equal(
      resolveRequestTenantSlug(
        new Headers({ host: "caswj.staging.timetrack.app" }),
        "",
        "https://timetrack.app",
      ),
      null,
    );
    assert.equal(
      resolveRequestTenantSlug(
        new Headers({ "x-forwarded-host": "caswj.staging.timetrack.app, internal" }),
        "staging.timetrack.app",
      ),
      "caswj",
    );
  });
});
