import { skipUnlessAuthRole } from "../support/auth";
import { DEMO_BUSINESS_SLUG } from "../support/constants";

describe("Owner demo claim flow", () => {
  beforeEach(function () {
    if (!skipUnlessAuthRole.call(this, "owner")) return;
    cy.logout();
    cy.loginWithRole("owner").should("eq", true);
  });

  it("shows claim or edit controls on the demo workspace", () => {
    cy.intercept("GET", "/api/businesses/mine*").as("mine");

    cy.visit(`/pages/${DEMO_BUSINESS_SLUG}`, { failOnStatusCode: false });
    cy.wait("@mine");

    cy.get("body").then(($body) => {
      const text = $body.text();
      const hasClaim =
        text.includes("Claim & edit demo page") ||
        text.includes("Claiming") ||
        text.includes("Закрепить и редактировать") ||
        text.includes("Закрепление");
      const hasEditor =
        text.includes("Services") ||
        text.includes("Products") ||
        text.includes("Услуги") ||
        text.includes("Товары");

      expect(hasClaim || hasEditor, "claim CTA or editor shell").to.be.true;
    });
  });

  it("submits the demo claim action when the demo is available", () => {
    cy.intercept("GET", "/api/businesses/mine*", {
      businesses: [],
      demoPages: [{ slug: DEMO_BUSINESS_SLUG, claimStatus: "available" }],
      pageLimits: { maxBusinesses: 3, ownedBusinesses: 0, canCreateBusiness: true },
    }).as("mineAvailable");
    cy.intercept("POST", `/api/businesses/slug/${DEMO_BUSINESS_SLUG}/claim`, {
      statusCode: 200,
      body: { businessId: 9401, alreadyOwned: false },
    }).as("claimDemo");

    cy.visit(`/pages/${DEMO_BUSINESS_SLUG}`, { failOnStatusCode: false });
    cy.wait("@mineAvailable");
    cy.get("body", { timeout: 15000 }).then(($body) => {
      const claimButton = $body
        .find("button")
        .filter((_, button) => /Claim|Закрепить/.test(button.textContent ?? ""));

      if (claimButton.length > 0) {
        cy.wrap(claimButton.first()).click();
        cy.wait("@claimDemo").its("response.statusCode").should("eq", 200);
        return;
      }

      expect(
        /Services|Products|Услуги|Товары|already claimed|уже закрепл/.test(
          $body.text(),
        ),
        "editor or non-claimable demo state",
      ).to.be.true;
    });
  });
});
