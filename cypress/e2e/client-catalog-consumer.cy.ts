import { skipUnlessAuthRole } from "../support/auth";
import { demoBusinessPath } from "../support/constants";

describe("Client catalogue consumer flows", () => {
  beforeEach(function () {
    if (!skipUnlessAuthRole.call(this, "client")) return;
    cy.logout();
    cy.clearConsumerStorage();
    cy.loginWithRole("client").should("eq", true);
  });

  // passing — commented for focused failure runs
  /*
  it("adds a catalogue item to favorites from the business page", () => {
    cy.intercept("GET", "/api/services*").as("services");

    cy.visit(demoBusinessPath(), { failOnStatusCode: false });
    cy.wait("@services");
    cy.clickFirstCatalogueFavorite();

    cy.visit("/favorites");
    cy.get("#favorites-search").should("be.visible");
    cy.contains("Your favorites list is empty").should("not.exist");
  });
  */

  it("adds a catalogue item to the request list", () => {
    cy.intercept("GET", "/api/services*").as("services");

    cy.visit(demoBusinessPath(), { failOnStatusCode: false });
    cy.wait("@services");
    cy.clickFirstCatalogueRequest();

    cy.location("pathname").should("eq", "/requests");
    cy.location("search").should("include", "item=");
    cy.contains("Your requests", { timeout: 10000 }).should("be.visible");
  });
});
