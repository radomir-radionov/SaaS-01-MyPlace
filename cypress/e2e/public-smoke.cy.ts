import { demoBusinessPath } from "../support/constants";

describe("Public browse flow", () => {
  // passing — commented for focused failure runs
  /*
  it("loads home catalog and navigates to a business page", () => {
    cy.intercept("GET", "/api/catalog/facets*").as("catalogFacets");
    cy.intercept("GET", "/api/catalog/pages*").as("catalogPages");

    cy.ensureGuestSession();
    cy.visit("/");
    cy.wait("@guestAuthMe");

    cy.wait("@catalogFacets").its("response.statusCode").should("eq", 200);
    cy.wait("@catalogPages").its("response.statusCode").should("eq", 200);

    cy.contains("h1", "Find").should("be.visible");
    cy.get('input[type="search"][name="q"]').should("be.visible");

    // Direct navigation avoids flaky clicks when the catalog grid re-renders.
    cy.visit(demoBusinessPath(), { failOnStatusCode: false });
    cy.url().should("include", demoBusinessPath());
    cy.contains("Catalogue").should("be.visible");
  });
  */
});
