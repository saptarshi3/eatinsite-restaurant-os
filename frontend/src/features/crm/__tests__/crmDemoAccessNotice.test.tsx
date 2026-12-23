import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import { describe, expect, it } from "vitest";
import { CrmDemoAccessNotice } from "../CrmDemoAccessNotice";

describe("CRM demo access notice", () => {
  it("explains why the no-sign-in demo cannot access CRM and links to sign in", () => {
    const html = renderToStaticMarkup(
      <StaticRouter location="/owner/customers">
        <CrmDemoAccessNotice />
      </StaticRouter>
    );

    expect(html).toContain("Sign in to open the live CRM");
    expect(html).toContain("The no-sign-in demo does not include staff credentials.");
    expect(html).toContain('href="/login"');
  });
});
