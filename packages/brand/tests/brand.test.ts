// Tests for the selected-tenant cookie and the logo and Blob helpers in src/cookie.ts and src/theme.ts.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { readSelectedTenantId, selectedTenantCookie, selectedTenantCookieOptions, timetrackTenantCookie } from "../src/cookie";
import { brandAssetSrc, brandCss, defaultTheme, isOwnedAvatarBlob, isOwnedBrandBlob, isVercelBlobUrl, publicLogoSrc, wordmarkSrc } from "../src/theme";

const jar = (values: Record<string, string>) => ({ get: (name: string) => (name in values ? { value: values[name] } : undefined) });

describe("readSelectedTenantId", () => {
  test("prefers the shared cookie, then Time Track's, then none", () => {
    assert.equal(readSelectedTenantId(jar({ [selectedTenantCookie]: "a", [timetrackTenantCookie]: "b" })), "a");
    assert.equal(readSelectedTenantId(jar({ [timetrackTenantCookie]: "b" })), "b");
    assert.equal(readSelectedTenantId(jar({ [selectedTenantCookie]: "" })), null);
    assert.equal(readSelectedTenantId(null), null);
  });

  test("the cookie is HttpOnly, Lax, site-wide, kept a year, and Secure in production", () => {
    const env = process.env as Record<string, string | undefined>;
    const before = env.NODE_ENV;
    try {
      env.NODE_ENV = "production";
      assert.deepEqual(selectedTenantCookieOptions(), { httpOnly: true, sameSite: "lax", secure: true, path: "/", maxAge: 31_536_000 });
      env.NODE_ENV = "development";
      assert.equal(selectedTenantCookieOptions().secure, false);
    } finally {
      env.NODE_ENV = before;
    }
  });
});

describe("Blob ownership", () => {
  const blob = (path: string) => `https://store1.public.blob.vercel-storage.com/${path}`;

  test("recognizes Vercel Blob URLs and stored Blob paths only", () => {
    assert.equal(isVercelBlobUrl(blob("orgs/t1/mark.png")), true);
    assert.equal(isVercelBlobUrl("orgs/t1/mark.png"), true);
    assert.equal(isVercelBlobUrl("https://blob.vercel-storage.com.evil.test/orgs/t1/mark.png"), false);
    assert.equal(isVercelBlobUrl("https://cdn.example.test/mark.png"), false);
  });

  test("a tenant owns only its own brand files", () => {
    assert.equal(isOwnedBrandBlob("t1", blob("orgs/t1/mark.png")), true);
    assert.equal(isOwnedBrandBlob("t1", "orgs/t1/wordmark.svg"), true);
    assert.equal(isOwnedBrandBlob("t1", blob("orgs/t10/mark.png")), false);
    assert.equal(isOwnedBrandBlob("t1", blob("orgs/t1/../t2/mark.png")), false);
    assert.equal(isOwnedBrandBlob("t1", "https://cdn.example.test/orgs/t1/mark.png"), false);
  });

  test("a person owns only their own avatar files", () => {
    assert.equal(isOwnedAvatarBlob("u1", blob("avatars/u1/face.jpg")), true);
    assert.equal(isOwnedAvatarBlob("u1", blob("avatars/u2/face.jpg")), false);
    assert.equal(isOwnedAvatarBlob("u1", blob("orgs/u1/face.jpg")), false);
  });
});

describe("logo sources", () => {
  test("Blob logos go through the brand route; site and outside URLs are used as they are", () => {
    assert.equal(brandAssetSrc("mark", "orgs/t1/mark.png"), "/brand/mark?v=orgs%2Ft1%2Fmark.png");
    assert.equal(brandAssetSrc("mark", "/brand/arts-is-mark.svg"), "/brand/arts-is-mark.svg");
    assert.equal(brandAssetSrc("mark", "https://cdn.example.test/mark.png"), "https://cdn.example.test/mark.png");
    assert.equal(brandAssetSrc("mark", null), null);
  });

  test("public logos must be absolute or site paths", () => {
    assert.equal(publicLogoSrc("https://cdn.example.test/m.png"), "https://cdn.example.test/m.png");
    assert.equal(publicLogoSrc("/m.png"), "/m.png");
    assert.equal(publicLogoSrc("orgs/t1/m.png"), null);
    assert.equal(publicLogoSrc("javascript:alert(1)"), null);
  });

  test("a wordmark falls back to the other surface's version", () => {
    const tenant = { wordmarkUrl: "/dark.svg", wordmarkOnLightUrl: null };
    assert.equal(wordmarkSrc(tenant, "dark"), "/dark.svg");
    assert.equal(wordmarkSrc(tenant, "light"), "/dark.svg");
    assert.equal(wordmarkSrc(null, "light"), null);
  });
});

test("brandCss writes the theme as light-mode variables", () => {
  const css = brandCss({ ...defaultTheme, primary: "#123456" });
  assert.match(css, /^:root:not\(\.dark\)\{/);
  assert.match(css, /--primary:#123456;/);
  assert.equal(brandCss(null), "");
});

test("brandCss writes nothing when a color is not a hex value, so a theme cannot inject CSS", () => {
  assert.equal(brandCss({ ...defaultTheme, primary: "red;}body{display:none" }), "");
});
