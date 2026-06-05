describe("Guest catalog discovery", () => {
  beforeEach(() => {
    cy.ensureGuestSession();
  });

  it("searches the home catalog", () => {
    cy.intercept("GET", "/api/catalog/search*").as("catalogSearch");

    cy.visit("/");
    cy.get('input[type="search"][name="q"]').type("cafe{enter}");

    cy.wait("@catalogSearch").its("response.statusCode").should("eq", 200);
  });

  it("switches catalog kind to services", () => {
    cy.intercept("GET", "/api/catalog/pages*").as("catalogPages");

    cy.visit("/");
    cy.wait("@catalogPages");

    cy.contains("button", "Services").click();
    cy.wait("@catalogPages").its("response.statusCode").should("eq", 200);
  });
});
