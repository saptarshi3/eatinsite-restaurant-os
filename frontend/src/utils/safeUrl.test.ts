import { describe, expect, it } from "vitest";
import { sanitizeExternalHref, sanitizeImageUrl, sanitizeUrl } from "./safeUrl";

describe("URL validation utility (SEC-037)", () => {
  it("accepts safe https URLs and relative same-origin paths", () => {
    expect(sanitizeUrl("https://cdn.example.com/dishes/tikka.webp")).toBe(
      "https://cdn.example.com/dishes/tikka.webp"
    );
    expect(sanitizeImageUrl("/images/dishes/paneer-tikka.webp")).toBe(
      "/images/dishes/paneer-tikka.webp"
    );
    expect(sanitizeExternalHref("https://pay.razorpay.com/checkout")).toBe(
      "https://pay.razorpay.com/checkout"
    );
  });

  it("rejects javascript, data, vbscript, protocol-relative, backslash, and malformed URLs", () => {
    expect(sanitizeUrl("javascript:alert(1)")).toBeNull();
    expect(sanitizeUrl("JAVASCRIPT:alert(1)")).toBeNull();
    expect(sanitizeUrl("data:text/html,<script>alert(1)</script>")).toBeNull();
    expect(sanitizeUrl("data:image/svg+xml;base64,PHN2Zz4=")).toBeNull();
    expect(sanitizeUrl("vbscript:msgbox(1)")).toBeNull();
    expect(sanitizeUrl("//evil.example.com/phish")).toBeNull();
    expect(sanitizeUrl("\\\\evil.example.com\\share")).toBeNull();
    expect(sanitizeUrl("not a url")).toBeNull();
    expect(sanitizeUrl("")).toBeNull();
    expect(sanitizeUrl("https://example.com/\nheader")).toBeNull();
  });

  it("enforces host allowlist when provided", () => {
    expect(
      sanitizeExternalHref("https://pay.razorpay.com/v1/link", ["razorpay.com"])
    ).toBe("https://pay.razorpay.com/v1/link");
    expect(
      sanitizeExternalHref("https://evil.example.com/pay", ["razorpay.com"])
    ).toBeUndefined();
  });

  it("blocks non-local http URLs even when allowLocalHttp is true", () => {
    expect(sanitizeUrl("http://evil.example.com/img.png", { allowLocalHttp: true })).toBeNull();
    expect(sanitizeUrl("http://127.0.0.1:18080/api/img", { allowLocalHttp: true })).toBe(
      "http://127.0.0.1:18080/api/img"
    );
    expect(sanitizeUrl("http://localhost:5173/test", { allowLocalHttp: false })).toBeNull();
  });
});
