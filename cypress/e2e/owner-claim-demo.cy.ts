import { skipUnlessAuthRole } from "../support/auth";
import { DEMO_BUSINESS_SLUG } from "../support/constants";

describe("Owner demo claim flow", () => {
  beforeEach(function () {
    if (!skipUnlessAuthRole.call(this, "owner")) return;
    cy.logout();
    cy.loginWithRole("owner").should("eq", true);
  });

  // passing — commented for focused failure runs
  /*
  it("shows claim or edit controls on the demo workspace", () => {
    cy.intercept("GET", "/api/businesses/mine*").as("mine");

    cy.visit(`/pages/${DEMO_BUSINESS_SLUG}`, { failOnStatusCode: false });
    cy.wait("@mine");

    cy.get("body").then(($body) => {
      const text = $body.text();
      const hasClaim =
        text.includes("Claim & edit demo page") || text.includes("Claiming");
      const hasEditor =
        text.includes("Services") || text.includes("Products");

      expect(hasClaim || hasEditor, "claim CTA or editor shell").to.be.true;
    });
  });
  */
});
