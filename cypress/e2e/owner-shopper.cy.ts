import { skipUnlessAuthRole } from "../support/auth";

describe("Owner shopper flows", () => {
  beforeEach(function () {
    if (!skipUnlessAuthRole.call(this, "owner")) return;
    cy.logout();
    cy.clearConsumerStorage();
    cy.loginWithRole("owner").should("eq", true);
  });

  it("can follow another business as a shopper", () => {
    cy.visit("/business/demo-cafe", { failOnStatusCode: false });
    cy.contains("button", /^Follow$/).click();
    cy.contains("button", /Following/i).should("be.visible");
  });

  it("can access messages inbox", () => {
    cy.visit("/messages");
    cy.contains("h1", "Messages").should("be.visible");
  });
});
