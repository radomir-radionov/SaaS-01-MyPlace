import { skipUnlessAuthRole } from "../support/auth";

describe("Owner workspace", () => {
  beforeEach(function () {
    if (!skipUnlessAuthRole.call(this, "owner")) return;
    cy.logout();
    cy.loginWithRole("owner").should("eq", true);
  });

  it("opens pages list with create action", () => {
    cy.visit("/pages");
    cy.contains("h1", "Pages").should("be.visible");
    cy.contains("button", "Create new page").should("be.visible");
  });

  it("opens overview and your-page shells", () => {
    cy.visit("/your-page", { failOnStatusCode: false });
    cy.location("pathname").should("include", "/your-page");

    cy.visit("/overview", { failOnStatusCode: false });
    cy.location("pathname").should("include", "/overview");
  });
});
