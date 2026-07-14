import { skipUnlessAuthRole } from "../support/auth";

describe("Owner shopper flows", () => {
  beforeEach(function () {
    if (!skipUnlessAuthRole.call(this, "owner")) return;
    cy.logout();
    cy.clearConsumerStorage();
    cy.loginWithRole("owner").should("eq", true);
  });

  it("can follow another business as a shopper", () => {
    cy.visit("/business/demo-salon", { failOnStatusCode: false });
    cy.followBusinessOnPage();
  });

  it("can access messages inbox", () => {
    cy.visit("/requests");
    cy.location("pathname", { timeout: 20000 }).should("eq", "/requests");
    cy.get("body", { timeout: 20000 }).should(($body) => {
      const text = $body.text();
      expect(
        text.includes("Your requests") ||
          text.includes("Select a conversation") ||
          text.includes("No requests yet"),
      ).to.eq(true);
    });
  });
});
