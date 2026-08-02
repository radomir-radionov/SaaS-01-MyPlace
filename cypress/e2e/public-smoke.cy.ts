import { demoBusinessPath } from "../support/constants";

describe("Public browse flow", () => {
  it("loads home catalog and navigates to a business page", () => {
    cy.ensureGuestSession();
    cy.visit("/");

    cy.get('input[type="search"][name="q"]').should("be.visible");

    // Direct navigation avoids flaky clicks when the catalog grid re-renders.
    cy.visit(demoBusinessPath(), { failOnStatusCode: false });
    cy.url().should("include", demoBusinessPath());
    cy.contains(/Catalogue|Каталог/).should("be.visible");
  });
});
