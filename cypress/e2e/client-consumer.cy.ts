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
    cy.followBusinessOnPage();

    cy.visit("/following");
    cy.assertSignedInFollowingPage();
  });

  it("opens favorites page from sidebar", () => {
    cy.visit("/");
    cy.get('a[href="/favorites"]').first().click({ force: true });
    cy.assertSignedInFavoritesPage();
  });

  it("opens favorites page", () => {
    cy.visit("/favorites");
    cy.assertSignedInFavoritesPage();
  });

  it("opens messages inbox", () => {
    cy.visit("/messages");
    cy.assertSignedInRequestsPage();
  });
});
