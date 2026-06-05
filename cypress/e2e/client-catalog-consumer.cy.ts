import { skipUnlessAuthRole } from "../support/auth";
import { demoBusinessPath } from "../support/constants";

describe("Client catalogue consumer flows", () => {
  beforeEach(function () {
    if (!skipUnlessAuthRole.call(this, "client")) return;
    cy.logout();
    cy.clearConsumerStorage();
    cy.loginWithRole("client").should("eq", true);
  });

  it("adds a catalogue item to favorites from the business page", () => {
    cy.intercept("GET", "/api/services*").as("services");

    cy.visit(demoBusinessPath(), { failOnStatusCode: false });
    cy.wait("@services");
    cy.contains("Catalogue").should("be.visible");

    cy.get(".scroll-mt-20.grid .business-card").first().click();
    cy.contains("button", "Add to favorites").click();

    cy.visit("/favorites");
    cy.contains("h1", "Favorites").should("be.visible");
    cy.contains("Your favorites list is empty").should("not.exist");
  });

  it("adds a catalogue item to the request list", () => {
    cy.intercept("GET", "/api/services*").as("services");

    cy.visit(demoBusinessPath(), { failOnStatusCode: false });
    cy.wait("@services");
    cy.contains("Catalogue").should("be.visible");

    cy.get(".scroll-mt-20.grid .business-card").first().click();
    cy.contains("button", /^Request$/).click();

    cy.visit("/requests");
    cy.contains("h1", "Requests").should("be.visible");
    cy.contains("No requests yet").should("not.exist");
  });
});
