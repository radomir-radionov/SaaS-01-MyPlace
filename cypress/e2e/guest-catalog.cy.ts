describe("Guest catalog discovery", () => {
  beforeEach(() => {
    cy.ensureGuestSession();
  });

  // passing — commented for focused failure runs
  /*
  it("searches the home catalog", () => {
    cy.intercept("GET", "/api/catalog/search*").as("catalogSearch");

    cy.visit("/");
    cy.get("#catalog-search").type("cafe");
    cy.wait("@catalogSearch", { timeout: 10000 })
      .its("response.statusCode")
      .should("eq", 200);
  });
  */

  /*
  it("switches catalog kind to services", () => {
    cy.intercept("GET", "/api/catalog/pages*").as("catalogPages");

    cy.visit("/");
    cy.wait("@catalogPages");
    cy.contains('[role="tab"]:visible', "Services").click();
    cy.wait("@catalogPages")
      .its("request.url")
      .should("include", "kind=services");
    cy.get('[role="tab"]:visible[aria-selected="true"]').contains("Services");
  });
  */
});
