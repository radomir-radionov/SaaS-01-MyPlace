import { skipUnlessAuthRole } from "../support/auth";
import { demoBusinessPath } from "../support/constants";

describe("Client messaging flows", () => {
  beforeEach(function () {
    if (!skipUnlessAuthRole.call(this, "client")) return;
    cy.logout();
    cy.loginWithRole("client").should("eq", true);
  });

  it("opens requests workspace from the business message action", () => {
    cy.intercept("GET", "/api/services*").as("services");

    cy.visit(demoBusinessPath(), { failOnStatusCode: false });
    cy.wait("@services");
    cy.get("button svg.lucide-message-square", { timeout: 15000 })
      .first()
      .closest("button")
      .click({ force: true });

    cy.location("pathname").should("eq", "/requests");
    cy.location("search").should("include", "item=");
  });
});
