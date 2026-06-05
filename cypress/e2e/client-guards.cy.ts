import { skipUnlessAuthRole } from "../support/auth";

describe("Client route guards", () => {
  beforeEach(function () {
    if (!skipUnlessAuthRole.call(this, "client")) return;
    cy.logout();
    cy.loginWithRole("client").should("eq", true);
  });

  it("redirects clients away from seller pages", () => {
    cy.visit("/pages", { failOnStatusCode: false });
    cy.location("pathname").should("eq", "/");
  });

  it("shows consumer nav destinations", () => {
    cy.visit("/");
    cy.contains("a", "Following").should("be.visible");
    cy.contains("a", "Cart").should("be.visible");
    cy.contains("a", "Requests").should("be.visible");
    cy.contains("a", "Messages").should("be.visible");
  });
});
