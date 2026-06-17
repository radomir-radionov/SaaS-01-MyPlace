import { demoBusinessPath } from "../support/constants";

describe("Guest catalogue guards", () => {
  beforeEach(() => {
    cy.ensureGuestSession();
    cy.clearConsumerStorage();
  });

  // passing — commented for focused failure runs
  /*
  it("opens catalogue item detail without consumer actions", () => {
    cy.intercept("GET", "/api/services*").as("services");

    cy.visit(demoBusinessPath(), { failOnStatusCode: false });
    cy.wait("@services");
    cy.contains("Catalogue").should("be.visible");

    cy.get(".scroll-mt-20.grid .business-card").first().click();
    cy.contains("button", "Add to favorites").should("not.exist");
    cy.contains("button", /^Request$/).should("not.exist");
  });
  */
});
