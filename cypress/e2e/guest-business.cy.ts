import { demoBusinessPath } from "../support/constants";

describe("Guest business page", () => {
  beforeEach(() => {
    cy.ensureGuestSession();
  });

  // passing — commented for focused failure runs
  /*
  it("reads reviews without compose access on the reviews page", () => {
    cy.intercept("GET", "**/api/businesses/slug/*").as("businessBySlug");
    cy.intercept("GET", "**/api/businesses/*/reviews*").as("reviews");

    cy.visit(demoBusinessPath("/reviews"), { failOnStatusCode: false });
    cy.wait("@guestAuthMe");
    cy.wait("@businessBySlug").its("response.statusCode").should("eq", 200);
    cy.wait("@reviews").its("response.statusCode").should("eq", 200);

    cy.contains("Sign in to write a review", { timeout: 15000 }).should(
      "be.visible",
    );
    cy.contains("a", "Sign in").should("be.visible");
  });
  */

  /*
  it("hides follow button for guests", () => {
    cy.intercept("GET", "**/api/businesses/slug/*").as("businessBySlug");

    cy.visit(demoBusinessPath(), { failOnStatusCode: false });
    cy.wait("@guestAuthMe");
    cy.wait("@businessBySlug").its("response.statusCode").should("eq", 200);

    cy.contains("button", /^Follow$/, { timeout: 15000 }).should("not.exist");
  });
  */
});
