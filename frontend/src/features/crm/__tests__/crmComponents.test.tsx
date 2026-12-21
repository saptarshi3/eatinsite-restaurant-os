import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  ConsentBadge,
  ConsentOptInModal,
  DateRangeControls,
  ErrorAlert,
  LoadingPanel,
  LoyaltyEnrolmentBadge,
  PhoneVerificationBadge,
  SegmentBadge,
} from "../components/CrmUi";

describe("CRM UI primitives", () => {
  it("renders inline error alert with optional retry button", () => {
    const htmlWithRetry = renderToStaticMarkup(
      <ErrorAlert message="Failed to fetch analytics" onRetry={() => undefined} />
    );
    expect(htmlWithRetry).toContain('role="alert"');
    expect(htmlWithRetry).toContain("Failed to fetch analytics");
    expect(htmlWithRetry).toContain("Retry");

    const htmlNoRetry = renderToStaticMarkup(<ErrorAlert message="Validation failed" />);
    expect(htmlNoRetry).toContain("Validation failed");
    expect(htmlNoRetry).not.toContain("Retry");
  });

  it("renders loading state with accessible status role", () => {
    const html = renderToStaticMarkup(<LoadingPanel label="Loading customer profile…" />);
    expect(html).toContain('role="status"');
    expect(html).toContain("Loading customer profile…");
  });

  it("renders segment and consent badges cleanly", () => {
    expect(renderToStaticMarkup(<SegmentBadge code="VIP" />)).toContain("VIP");
    expect(renderToStaticMarkup(<SegmentBadge code="LOYALTY_ACTIVE" />)).toContain(
      "Loyalty active"
    );
    expect(renderToStaticMarkup(<ConsentBadge status="OPTED_IN" />)).toContain("Opted in");
    expect(renderToStaticMarkup(<ConsentBadge status="OPTED_OUT" />)).toContain("Opted out");
    expect(renderToStaticMarkup(<ConsentBadge status="UNSET" />)).toContain("Unset");
  });

  it("shows custom date inputs only when custom preset is selected", () => {
    const presetHtml = renderToStaticMarkup(
      <DateRangeControls
        preset="30d"
        range={{ from: "2026-11-21", to: "2026-12-20" }}
        onPresetChange={() => undefined}
        onCustomChange={() => undefined}
        inactiveDays={30}
        onInactiveDaysChange={() => undefined}
      />
    );
    expect(presetHtml).toContain("Today");
    expect(presetHtml).toContain("Last 7 days");
    expect(presetHtml).toContain("Last 30 days");
    expect(presetHtml).toContain("Last 90 days");
    expect(presetHtml).not.toContain('type="date"');
    expect(presetHtml).toContain("Inactive after (days)");

    const customHtml = renderToStaticMarkup(
      <DateRangeControls
        preset="custom"
        range={{ from: "2026-11-21", to: "2026-12-20" }}
        onPresetChange={() => undefined}
        onCustomChange={() => undefined}
      />
    );
    expect(customHtml).toContain('type="date"');
    expect(customHtml).toContain("2026-11-21");
    expect(customHtml).toContain("2026-12-20");
  });

  it("renders phone verification and loyalty enrolment badges", () => {
    expect(renderToStaticMarkup(<PhoneVerificationBadge verified />)).toContain("Phone verified");
    expect(renderToStaticMarkup(<PhoneVerificationBadge verified={false} />)).toContain(
      "Unverified"
    );
    expect(renderToStaticMarkup(<LoyaltyEnrolmentBadge enrolled />)).toContain("Loyalty");
    expect(renderToStaticMarkup(<LoyaltyEnrolmentBadge enrolled={false} />)).toContain(
      "No loyalty"
    );
  });

  it("renders evidence-backed ConsentOptInModal without ADMIN_MANUAL option", () => {
    const html = renderToStaticMarkup(
      <ConsentOptInModal
        open
        customerLabel="Asha Rao"
        channel="WHATSAPP"
        submitting={false}
        serverError="Evidence required"
        onClose={() => undefined}
        onSubmit={() => undefined}
      />
    );
    expect(html).toContain("Record opt-in consent with evidence");
    expect(html).toContain("Asha Rao");
    expect(html).toContain("WhatsApp");
    expect(html).toContain("Evidence source");
    expect(html).toContain("Purpose");
    expect(html).toContain("Evidence reference");
    expect(html).toContain("Captured at");
    expect(html).toContain("Evidence required");
    expect(html).not.toContain("ADMIN_MANUAL");
  });
});
