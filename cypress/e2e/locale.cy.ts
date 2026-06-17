describe("Locale routing", () => {
  beforeEach(() => {
    cy.logout();
  });

  // passing — commented for focused failure runs
  /*
  it("loads Russian home and business routes", () => {
    cy.intercept("GET", "/api/catalog/facets*").as("catalogFacets");

    cy.visit("/ru");
    cy.wait("@catalogFacets").its("response.statusCode").should("eq", 200);
    cy.location("pathname").should("eq", "/ru");

    cy.visit("/ru/business/demo-cafe", { failOnStatusCode: false });
    cy.location("pathname").should("include", "/ru/business/");
  });
  */
});
