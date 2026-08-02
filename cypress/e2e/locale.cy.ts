describe("Locale routing", () => {
  beforeEach(() => {
    cy.logout();
  });

  it("loads Russian home (default, no prefix) and English with /en", () => {
    cy.visit("/", { failOnStatusCode: false });
    cy.location("pathname", { timeout: 15000 }).should("eq", "/");
    cy.get("#settings-language").should("not.exist");
    cy.get('input[type="search"][name="q"]', { timeout: 15000 }).should(
      "be.visible",
    );
    // Home catalog syncs filter state via history.replaceState after hydration.
    cy.wait(500);
    cy.location("pathname").should("eq", "/");

    cy.visit("/business/demo-salon", { failOnStatusCode: false });
    cy.location("pathname").should("include", "/business/");

    cy.visit("/en", { failOnStatusCode: false });
    cy.location("pathname", { timeout: 15000 }).should("eq", "/en");
  });

  it("switches locale from settings", () => {
    cy.visit("/settings", { failOnStatusCode: false });
    cy.get("#settings-language", { timeout: 15000 }).should("have.value", "ru");

    cy.get("#settings-language").select("en");
    cy.location("pathname", { timeout: 15000 }).should("eq", "/en/settings");
    cy.get("#settings-language").should("have.value", "en");

    cy.get("#settings-language").select("ru");
    cy.location("pathname", { timeout: 15000 }).should("eq", "/settings");
    cy.get("#settings-language").should("have.value", "ru");
  });
});
