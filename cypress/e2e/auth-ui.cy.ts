import { skipUnlessAuthRole } from "../support/auth";

describe("Auth UI flows", () => {
  beforeEach(() => {
    cy.logout();
  });

  it("renders sign-in and sign-up pages", () => {
    cy.visit("/sign-in");
    cy.contains("h1", /Sign in|Вход/).should("be.visible");
    cy.get('input[type="email"]').should("be.visible");

    cy.visit("/sign-up");
    cy.contains("h1", /Sign up|Регистрация/).should("be.visible");
  });

  it("redirects signed-in users away from sign-in", function () {
    if (!skipUnlessAuthRole.call(this, "owner")) return;
    cy.loginWithRole("owner").should("eq", true);
    cy.visit("/sign-in");
    cy.location("pathname").should("not.eq", "/sign-in");
  });
});
