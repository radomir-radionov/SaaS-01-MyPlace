import { skipUnlessAuthRole } from "../support/auth";
import { demoBusinessPath } from "../support/constants";

describe("Client messaging flows", () => {
  beforeEach(function () {
    if (!skipUnlessAuthRole.call(this, "client")) return;
    cy.logout();
    cy.clearConsumerStorage();
    cy.loginWithRole("client").should("eq", true);
  });

  it("opens requests workspace from the business message action", () => {
    cy.intercept("GET", "/api/services*").as("services");

    cy.visit(demoBusinessPath(), { failOnStatusCode: false });
    cy.wait("@services");
    cy.get(".scroll-mt-20.grid .business-card", { timeout: 15000 }).should(
      "have.length.at.least",
      1,
    );
    cy.get('button[aria-label="Message"]', { timeout: 15000 })
      .should("be.visible")
      .and("be.enabled")
      .click();

    cy.location("pathname").should("eq", "/requests");
    cy.location("search").should("include", "item=");
  });
});
