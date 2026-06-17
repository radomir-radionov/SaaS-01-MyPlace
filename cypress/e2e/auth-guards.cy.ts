describe("Auth guard flow", () => {
  beforeEach(() => {
    cy.logout();
  });

  // passing — commented for focused failure runs
  /*
  it("redirects guests away from protected pages to sign-in", () => {
    cy.visit("/profile", { failOnStatusCode: false });
    cy.location("pathname").should("eq", "/sign-in");
    cy.location("search").should("include", "next=%2Fprofile");
    cy.contains("h1", "Sign in").should("be.visible");

    cy.visit("/pages", { failOnStatusCode: false });
    cy.location("pathname").should("eq", "/sign-in");
    cy.location("search").should("include", "next=%2Fpages");
  });
  */

  /*
  it("keeps public pages accessible for guests", () => {
    cy.visit("/");
    cy.location("pathname").should("eq", "/");
    cy.contains("h1", "Find").should("be.visible");

    cy.visit("/business/demo-cafe", { failOnStatusCode: false });
    cy.location("pathname").should("include", "/business/");
  });
  */
});
