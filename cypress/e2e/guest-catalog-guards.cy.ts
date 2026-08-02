import { demoBusinessPath } from "../support/constants";

describe("Guest catalogue guards", () => {
  beforeEach(() => {
    cy.ensureGuestSession();
  });

  it("opens catalogue item detail without shopper actions", () => {
    cy.visit(demoBusinessPath(), { failOnStatusCode: false });
    cy.contains(/Catalogue|Каталог/, { timeout: 15000 }).should("be.visible");

    cy.get(".scroll-mt-20.grid .business-card").first().click();
    cy.contains("button", "Add to favorites").should("not.exist");
    cy.contains("button", /^Request$/).should("not.exist");
  });

  it("opens dedicated service and product item pages", () => {
    cy.visit(demoBusinessPath("/services/haircut"), { failOnStatusCode: false });
    cy.location("pathname").should("include", "/business/demo-salon/services/haircut");
    cy.contains(/Haircut|Стрижка/, { timeout: 15000 }).should("be.visible");
    cy.contains("button", /Contact|Связаться/, { timeout: 15000 }).should("be.visible");
    cy.contains("button", /^Request$/).should("not.exist");

    cy.visit(demoBusinessPath("/products/styling-paste"), {
      failOnStatusCode: false,
    });
    cy.location("pathname").should(
      "include",
      "/business/demo-salon/products/styling-paste",
    );
    cy.contains(/Styling paste|Паста для укладки/, { timeout: 15000 }).should(
      "be.visible",
    );
    cy.contains("button", /Contact|Связаться/, { timeout: 15000 }).should("be.visible");
    cy.contains("button", "Add to favorites").should("not.exist");
  });
});
