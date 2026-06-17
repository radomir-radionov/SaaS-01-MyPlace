import { skipUnlessAuthRole } from "../support/auth";

describe("Client route guards", () => {
  beforeEach(function () {
    if (!skipUnlessAuthRole.call(this, "client")) return;
    cy.logout();
    cy.loginWithRole("client").should("eq", true);
  });

  // passing — commented for focused failure runs
  /*
  it("redirects clients away from seller pages", () => {
    cy.visit("/pages", { failOnStatusCode: false });
    cy.location("pathname").should("eq", "/");
  });
  */

  /*
  it("shows consumer nav destinations", () => {
    cy.visit("/");
    cy.get('a[href="/following"]').should("be.visible");
    cy.get('a[href="/favorites"]').should("be.visible");
    cy.get('a[href="/requests"]').should("be.visible");
  });
  */
});
