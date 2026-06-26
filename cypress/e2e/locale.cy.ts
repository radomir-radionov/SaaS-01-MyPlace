describe("Locale routing", () => {
  beforeEach(() => {
    cy.logout();
  });

  it("loads Russian home and business routes", () => {
    cy.visit("/ru", { failOnStatusCode: false });
    cy.location("pathname", { timeout: 15000 }).should("eq", "/ru");
    cy.contains("h1", "Найдите", { timeout: 15000 }).should("be.visible");

    cy.visit("/ru/business/demo-cafe", { failOnStatusCode: false });
    cy.location("pathname").should("include", "/ru/business/");
  });
});
