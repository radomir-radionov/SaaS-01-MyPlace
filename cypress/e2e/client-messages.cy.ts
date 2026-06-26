import { skipUnlessAuthRole } from "../support/auth";
import { demoBusinessPath } from "../support/constants";

describe("Client messaging flows", () => {
  beforeEach(function () {
    if (!skipUnlessAuthRole.call(this, "client")) return;
    cy.logout();
    cy.clearConsumerStorage();
    cy.loginWithRole("client").should("eq", true);
    cy.stubCatalogInfinitePagination();
  });

  it("opens requests workspace from the business message action", () => {
    cy.viewport(1400, 900);
    cy.visit(demoBusinessPath(), {
      failOnStatusCode: false,
      onBeforeLoad(win) {
        for (const key of Object.keys(win.localStorage)) {
          if (key.startsWith("myplace-")) {
            win.localStorage.removeItem(key);
          }
        }
      },
    });
    cy.waitForCatalogueConsumerActions();
    cy.get('div.xl\\:flex [data-cy="profile-message-btn"]', { timeout: 15000 })
      .should("be.visible")
      .click();

    cy.location("pathname", { timeout: 15000 }).should("eq", "/requests");
    cy.location("search").should("include", "item=");
  });
});
