import { skipUnlessAuthRole } from "../support/auth";

describe("Authenticated user flows", () => {
  context("Client flow", () => {
    beforeEach(function () {
      if (!skipUnlessAuthRole.call(this, "client")) return;
      cy.logout();
      cy.loginWithRole("client").should("eq", true);
    });

    // passing — commented for focused failure runs
    /*
    it("opens protected client pages and can access business follow action", () => {
      cy.visit("/favorites");
      cy.assertSignedInFavoritesPage();

      cy.visit("/following");
      cy.assertSignedInFollowingPage();

      cy.visit("/business/demo-cafe", { failOnStatusCode: false });
      cy.contains("button", /^Follow$|^Following$/i).should("be.visible");
    });
    */
  });

  context("Owner flow", () => {
    beforeEach(function () {
      if (!skipUnlessAuthRole.call(this, "owner")) return;
      cy.logout();
      cy.loginWithRole("owner").should("eq", true);
    });

    // passing — commented for focused failure runs
    /*
    it("opens seller workspace pages", () => {
      cy.visit("/pages");
      cy.contains("h1", "Pages").should("be.visible");
      cy.getCreatePageButton().should("be.visible");
    });
    */
  });
});
