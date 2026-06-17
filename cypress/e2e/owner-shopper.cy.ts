import { skipUnlessAuthRole } from "../support/auth";

describe("Owner shopper flows", () => {
  beforeEach(function () {
    if (!skipUnlessAuthRole.call(this, "owner")) return;
    cy.logout();
    cy.clearConsumerStorage();
    cy.loginWithRole("owner").should("eq", true);
  });

  // passing — commented for focused failure runs
  /*
  it("can follow another business as a shopper", () => {
    cy.visit("/business/demo-cafe", { failOnStatusCode: false });
    cy.followBusinessOnPage();
  });
  */

  /*
  it("can access messages inbox", () => {
    cy.visit("/messages");
    cy.assertSignedInRequestsPage();
  });
  */
});
