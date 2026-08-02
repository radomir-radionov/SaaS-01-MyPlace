describe("Auth guard flow", () => {
  beforeEach(() => {
    cy.logout();
  });

  it("redirects guests away from protected pages to sign-in", () => {
    cy.visit("/profile", { failOnStatusCode: false });
    cy.location("pathname").should("eq", "/sign-in");
    cy.location("search").should("include", "next=%2Fprofile");
    cy.contains("h1", /Sign in|Вход/).should("be.visible");

    cy.visit("/pages", { failOnStatusCode: false });
    cy.location("pathname").should("eq", "/sign-in");
    cy.location("search").should("include", "next=%2Fpages");
  });

  it("keeps public pages accessible for guests", () => {
    cy.visit("/");
    cy.location("pathname").should("eq", "/");
    cy.get('input[type="search"][name="q"]').should("be.visible");

    cy.visit("/business/demo-salon", { failOnStatusCode: false });
    cy.location("pathname").should("include", "/business/");
  });
});
