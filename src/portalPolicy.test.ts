import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { PORTAL_URL, decideNavigation } from "./portalPolicy";

describe("Troop 789 portal navigation", () => {
  it("keeps example.org portal in the app", () => {
    assert.equal(PORTAL_URL, "https://example.org/scouts/");
    assert.equal(decideNavigation("https://example.org/scouts", true), "allow");
    assert.equal(decideNavigation("https://www.example.org/scouts/_stcore/stream", true), "allow");
    assert.equal(decideNavigation("https://example.org/cdn-cgi/challenge", true), "allow");
    assert.equal(decideNavigation("https://example.org/leaders", true), "external");
    assert.equal(decideNavigation("https://example.org/troop789/scouts", true), "external");
  });

  it("opens the live scout portal", () => {
    assert.equal(decideNavigation(PORTAL_URL, true), "allow");
    assert.equal(decideNavigation("https://legacy.example.org/troop789/scouts", true), "allow");
    assert.equal(
      decideNavigation("https://legacy.example.org/troop789/scouts/?next=home#badges", true),
      "allow",
    );
  });

  it("keeps portal assets, media, and the streamlit core in the app", () => {
    assert.equal(
      decideNavigation("https://legacy.example.org/troop789/scouts/static/js/index.js", true),
      "allow",
    );
    assert.equal(
      decideNavigation("https://legacy.example.org/troop789/scouts/_stcore/stream", true),
      "allow",
    );
    assert.equal(
      decideNavigation("https://legacy.example.org/troop789/scouts/media/worksheet.pdf", true),
      "allow",
    );
    assert.equal(
      decideNavigation("https://www.legacy.example.org/troop789/scouts/login", true),
      "allow",
    );
    assert.equal(
      decideNavigation("wss://legacy.example.org/troop789/scouts/_stcore/stream", true),
      "allow",
    );
  });

  it("allows the same-site Cloudflare paths the portal may need", () => {
    assert.equal(decideNavigation("https://legacy.example.org/cdn-cgi/challenge-platform/h/g/jsd", true), "allow");
  });

  it("sends other legacy host pages out to Safari", () => {
    assert.equal(decideNavigation("https://legacy.example.org/troop789/", true), "external");
    assert.equal(decideNavigation("https://legacy.example.org/troop789/leaders/", true), "external");
    assert.equal(decideNavigation("https://legacy.example.org/troop789/join.html", true), "external");
    assert.equal(decideNavigation("https://legacy.example.org/troop789/scouts-not-the-portal", true), "external");
  });

  it("never keeps Troop 456 inside this app", () => {
    assert.equal(decideNavigation("https://legacy.example.org/troop456/scouts/", true), "external");
    assert.equal(decideNavigation("https://legacy.example.org/troop456/", true), "external");
  });

  it("normalizes path tricks that would leave the portal", () => {
    assert.equal(
      decideNavigation("https://legacy.example.org/troop789/scouts/../leaders/", true),
      "external",
    );
    assert.equal(
      decideNavigation("https://legacy.example.org/troop789/scouts/../../troop456/scouts", true),
      "external",
    );
  });

  it("opens real external sites in Safari and blocks odd schemes", () => {
    assert.equal(decideNavigation("https://www.scouting.org/programs/scouts-bsa/", true), "external");
    assert.equal(decideNavigation("mailto:troop789@example.com", true), "external");
    assert.equal(decideNavigation("tel:+15405550142", true), "external");
    assert.equal(decideNavigation("javascript:alert(1)", true), "block");
    assert.equal(decideNavigation("", true), "block");
    assert.equal(decideNavigation("https://legacy.example.org:8443/troop789/scouts/", true), "external");
    assert.equal(decideNavigation("https://legacy.example.org.evil.com/troop789/scouts/", true), "external");
  });

  it("does not pop Safari for a nested frame", () => {
    assert.equal(decideNavigation("https://example.com/embed", false), "block");
    assert.equal(decideNavigation("https://legacy.example.org/troop789/scouts/component/x", false), "allow");
    assert.equal(decideNavigation("mailto:scout@example.com", false), "block");
  });

  it("allows blank documents and in-page downloads", () => {
    assert.equal(decideNavigation("about:blank", true), "allow");
    assert.equal(decideNavigation("about:srcdoc", true), "allow");
    assert.equal(decideNavigation("blob:https://legacy.example.org/8c1a", true), "allow");
    assert.equal(decideNavigation("data:application/pdf;base64,AAA", true), "allow");
  });
});
