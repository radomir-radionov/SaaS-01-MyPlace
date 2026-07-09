import { demoBusinessPath } from "../support/constants";

describe("Guest business page", () => {
  beforeEach(() => {
    cy.ensureGuestSession();
  });

  it("reads reviews without compose access on the reviews page", () => {
    cy.intercept("GET", "**/api/businesses/*/reviews*").as("reviews");

    cy.visit(demoBusinessPath("/reviews"), { failOnStatusCode: false });
    cy.wait("@reviews").its("response.statusCode").should("eq", 200);

    cy.contains("Sign in to write a review", { timeout: 15000 })
      .scrollIntoView()
      .should("be.visible");
    cy.contains("a", "Sign in").scrollIntoView().should("be.visible");
  });

  it("hides follow button for guests", () => {
    cy.visit(demoBusinessPath(), { failOnStatusCode: false });
    cy.contains("h2", "Catalogue", { timeout: 15000 }).should("be.visible");

    cy.contains("button", /^Follow$/, { timeout: 15000 }).should("not.exist");
  });
});
