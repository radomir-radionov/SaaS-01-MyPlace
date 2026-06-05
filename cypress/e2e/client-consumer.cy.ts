import { skipUnlessAuthRole } from "../support/auth";

describe("Client consumer flows", () => {
  beforeEach(function () {
    if (!skipUnlessAuthRole.call(this, "client")) return;
    cy.logout();
    cy.clearConsumerStorage();
    cy.loginWithRole("client").should("eq", true);
  });

  it("follows a business and opens following page", () => {
    cy.visit("/business/demo-cafe", { failOnStatusCode: false });
    cy.contains("button", /^Follow$/).click();
    cy.contains("button", /Following/i).should("be.visible");

    cy.visit("/following");
    cy.contains("h1", "Following").should("be.visible");
  });

  it("opens cart page from sidebar", () => {
    cy.visit("/");
    cy.contains("a", "Cart").click();
    cy.location("pathname").should("eq", "/cart");
    cy.contains("h1", "Cart").should("be.visible");
  });

  it("opens favorites page", () => {
    cy.visit("/favorites");
    cy.contains("h1", "Favorites").should("be.visible");
  });

  it("opens messages inbox", () => {
    cy.visit("/messages");
    cy.contains("h1", "Messages").should("be.visible");
  });
});
