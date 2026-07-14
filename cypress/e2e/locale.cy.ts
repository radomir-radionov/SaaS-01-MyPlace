describe("Locale routing", () => {
  beforeEach(() => {
    cy.logout();
  });

  it("loads Russian home and business routes", () => {
    cy.visit("/ru", { failOnStatusCode: false });
    cy.location("pathname", { timeout: 15000 }).should("eq", "/ru");
    cy.contains("h1", "Найдите", { timeout: 15000 }).should("be.visible");
    // Home catalog syncs filter state via history.replaceState after hydration.
    cy.wait(500);
    cy.location("pathname").should("eq", "/ru");

    cy.visit("/ru/business/demo-salon", { failOnStatusCode: false });
    cy.location("pathname").should("include", "/ru/business/");
  });
});
