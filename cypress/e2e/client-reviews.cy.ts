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
    cy.get("#review-comment").type(
      "Great coffee and friendly staff on every visit.",
    );
    cy.contains("button", "Submit review").click();

    cy.wait("@submitReview").then((interception) => {
      expect(interception.response?.statusCode).to.be.oneOf([200, 429]);
    });
  });
});
