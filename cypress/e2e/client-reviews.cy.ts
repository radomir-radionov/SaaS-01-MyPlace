import { skipUnlessAuthRole } from "../support/auth";
import { demoBusinessPath } from "../support/constants";

describe("Client review flows", () => {
  beforeEach(function () {
    if (!skipUnlessAuthRole.call(this, "client")) return;
    cy.logout();
    cy.loginWithRole("client").should("eq", true);
  });

  it("submits a review on the business reviews page", () => {
    cy.intercept("POST", "/api/businesses/*/reviews").as("submitReview");

    cy.visit(demoBusinessPath("/reviews"), { failOnStatusCode: false });
    cy.get("#page-review-comment", { timeout: 20000 })
      .should("be.visible")
      .type("Great coffee and friendly staff on every visit.");
    cy.get('button[aria-label="Submit review"]')
      .filter(":visible")
      .first()
      .click();
    cy.contains("Set your rating", { timeout: 10_000 }).should("be.visible");
    cy.contains("button", "Save").click();

    cy.wait("@submitReview").then((interception) => {
      expect(interception.response?.statusCode).to.be.oneOf([200, 429]);
    });
  });
});
