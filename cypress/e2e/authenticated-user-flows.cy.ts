import { skipUnlessAuthRole } from "../support/auth";

describe("Authenticated user flows", () => {
  context("Client flow", () => {
    beforeEach(function () {
      if (!skipUnlessAuthRole.call(this, "client")) return;
      cy.logout();
      cy.loginWithRole("client").should("eq", true);
    });

    it("opens protected client pages and can access business follow action", () => {
      cy.visit("/favorites");
      cy.assertSignedInFavoritesPage();

      cy.visit("/following");
      cy.assertSignedInFollowingPage();

      cy.visit("/business/demo-salon", { failOnStatusCode: false });
      cy.contains("h2", "Catalogue", { timeout: 15000 }).should("be.visible");
      cy.get('button[aria-label="Follow"], button[aria-label="Following"]', {
        timeout: 15000,
      })
        .filter(":visible")
        .first()
        .should("be.visible");
    });
  });

  context("Owner flow", () => {
    beforeEach(function () {
      if (!skipUnlessAuthRole.call(this, "owner")) return;
      cy.logout();
      cy.loginWithRole("owner").should("eq", true);
    });

    it("opens seller workspace pages", () => {
      cy.visit("/pages");
      cy.contains("h1", "Pages").should("be.visible");
      cy.getCreatePageButton().should("be.visible");
    });
  });
});
