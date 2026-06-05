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
      cy.contains("h1", "Favorites").should("be.visible");

      cy.visit("/following");
      cy.contains("h1", "Following").should("be.visible");

      cy.visit("/business/demo-cafe", { failOnStatusCode: false });
      cy.contains("button", /^Follow$/).should("be.visible");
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
      cy.contains("button", "Create new page").should("be.visible");
    });
  });
});
