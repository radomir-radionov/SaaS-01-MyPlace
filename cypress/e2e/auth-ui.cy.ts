import { skipUnlessAuthRole } from "../support/auth";

describe("Auth UI flows", () => {
  beforeEach(() => {
    cy.logout();
  });

  // passing — commented for focused failure runs
  /*
  it("renders sign-in and sign-up pages", () => {
    cy.visit("/sign-in");
    cy.contains("h1", "Sign in").should("be.visible");
    cy.get('input[type="email"]').should("be.visible");

    cy.visit("/sign-up");
    cy.contains("h1", "Sign up").should("be.visible");
  });
  */

  /*
  it("redirects signed-in users away from sign-in", function () {
    if (!skipUnlessAuthRole.call(this, "client")) return;
    cy.loginWithRole("client").should("eq", true);
    cy.visit("/sign-in");
    cy.location("pathname").should("not.eq", "/sign-in");
  });
  */
});
