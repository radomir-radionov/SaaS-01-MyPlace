import { demoBusinessPath } from "../support/constants";

describe("Guest business page", () => {
  beforeEach(() => {
    cy.ensureGuestSession();
  });

  it("shows catalogue for guests", () => {
    cy.visit(demoBusinessPath(), { failOnStatusCode: false });
    cy.contains("h2", /Catalogue|Каталог/, { timeout: 15000 }).should("be.visible");
    cy.get("[data-cy=catalog-sale-badge]").should("be.visible");
    cy.contains(/Portfolio|Портфолио/, { timeout: 15000 }).should("be.visible");
    cy.contains(/Location & hours|Локация и время/, { timeout: 15000 }).should(
      "be.visible",
    );
  });

  it("opens contact-out options without shopper checkout", () => {
    cy.visit(demoBusinessPath(), { failOnStatusCode: false });
    cy.contains("h2", /Catalogue|Каталог/, { timeout: 15000 }).should("be.visible");

    cy.get(".scroll-mt-20.grid .business-card").first().click();
    cy.get('[role="dialog"]', { timeout: 10000 })
      .last()
      .within(() => {
        cy.contains("button", /Contact|Связаться/).click();
      });
    cy.get('[role="dialog"]', { timeout: 10000 }).last().within(() => {
      cy.contains(/salon@example\.test|\+375 17 200-10-00/).should("be.visible");
      cy.contains("button", /Close|Закрыть/).click();
    });

    cy.contains("button", /^Follow$/, { timeout: 15000 }).should("not.exist");
    cy.contains("button", /Checkout|Оформить/).should("not.exist");
  });

  it("has no shopper follow/cart controls", () => {
    cy.visit(demoBusinessPath(), { failOnStatusCode: false });
    cy.contains("h2", /Catalogue|Каталог/, { timeout: 15000 }).should("be.visible");

    cy.contains("button", /^Follow$/, { timeout: 15000 }).should("not.exist");
    cy.get('[data-cy="catalog-favorite-btn"]').should("not.exist");
    cy.get('[data-cy="catalog-request-btn"]').should("not.exist");
  });
});
