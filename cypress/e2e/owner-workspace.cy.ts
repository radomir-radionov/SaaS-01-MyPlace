import { skipUnlessAuthRole } from "../support/auth";

describe("Owner workspace", () => {
  beforeEach(function () {
    if (!skipUnlessAuthRole.call(this, "owner")) return;
    cy.logout();
    cy.loginWithRole("owner").should("eq", true);
  });

  it("opens pages list with create action", () => {
    cy.visit("/pages");
    cy.contains("h1", /Pages|Страницы/).should("be.visible");
    cy.getCreatePageButton().should("be.visible");
  });

  it("opens your-page shell", () => {
    cy.visit("/your-page", { failOnStatusCode: false });
    cy.location("pathname").should("include", "/your-page");
  });
});
