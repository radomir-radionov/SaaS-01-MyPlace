import { skipUnlessAuthRole } from "../support/auth";
import { DEMO_BUSINESS_SLUG } from "../support/constants";

const mockOwnedBusiness = {
  businessId: 9101,
  slug: DEMO_BUSINESS_SLUG,
  name: "Mock Owner Page",
  pageActive: true,
};

describe("Owner catalog management", () => {
  beforeEach(function () {
    if (!skipUnlessAuthRole.call(this, "owner")) return;
    cy.logout();
    cy.loginWithRole("owner").should("eq", true);
  });

  it("renders an owned page workspace link when pages exist", () => {
    cy.intercept("GET", "/api/businesses/mine*", {
      businesses: [mockOwnedBusiness],
      demoPages: [
        { slug: "demo-salon", claimStatus: "available" },
        { slug: "demo-tattoo", claimStatus: "available" },
        { slug: "demo-craftsman", claimStatus: "available" },
      ],
      pageLimits: { maxBusinesses: 3, ownedBusinesses: 1, canCreateBusiness: true },
    }).as("myBusinesses");

    cy.visit("/pages");
    cy.waitForAuthenticatedSession();
    cy.wait("@myBusinesses");
    cy.contains("h1", /Pages|Страницы/).should("be.visible");
    cy.get(`a[href="/pages/${mockOwnedBusiness.slug}"]`).should("exist");
  });

  it("always shows catalogue add buttons in the page workspace editor", () => {
    cy.intercept("GET", "/api/businesses/mine*", {
      businesses: [mockOwnedBusiness],
      demoPages: [{ slug: DEMO_BUSINESS_SLUG, claimStatus: "owned" }],
      pageLimits: { maxBusinesses: 3, ownedBusinesses: 1, canCreateBusiness: true },
    }).as("myBusinesses");

    cy.visit(`/pages/${DEMO_BUSINESS_SLUG}`, { failOnStatusCode: false });
    cy.waitForAuthenticatedSession();
    cy.wait("@myBusinesses");

    cy.contains("h2", /Catalogue|Каталог/, { timeout: 15000 }).scrollIntoView();
    cy.getCatalogueEditCategoriesButton()
      .should("be.visible")
      .and("have.attr", "aria-label")
      .and("match", /Edit categories|Редактировать категории/);
    cy.getCatalogueAddItemButton()
      .should("be.visible")
      .and("have.attr", "aria-label")
      .and("match", /Add service|Добавить услугу/);

    cy.contains('[role="tab"]', /Products|Товары/).click();
    cy.getCatalogueEditCategoriesButton().should("be.visible");
    cy.getCatalogueAddItemButton()
      .should("be.visible")
      .and("have.attr", "aria-label")
      .and("match", /Add product|Добавить товар/);
  });

  it("opens category editing and saves a new category", () => {
    cy.intercept("GET", "/api/businesses/mine*", {
      businesses: [mockOwnedBusiness],
      demoPages: [{ slug: DEMO_BUSINESS_SLUG, claimStatus: "owned" }],
      pageLimits: { maxBusinesses: 3, ownedBusinesses: 1, canCreateBusiness: true },
    }).as("myBusinesses");

    cy.visit(`/pages/${DEMO_BUSINESS_SLUG}`, { failOnStatusCode: false });
    cy.waitForAuthenticatedSession();
    cy.wait("@myBusinesses");
    cy.contains("h2", /Catalogue|Каталог/, { timeout: 15000 }).scrollIntoView();

    cy.getCatalogueEditCategoriesButton().click();
    cy.contains('[role="dialog"]', /Service categories|Категории услуг/, {
      timeout: 10000,
    }).within(() => {
      cy.contains("button", /Add category|Добавить категорию/).click();
      cy.get('input[aria-label="Category name"], input[aria-label="Название категории"]')
        .last()
        .clear()
        .type("E2E Services");
      cy.contains("button", /Save categories|Сохранить категории/).click();
    });
    cy.contains("button", /Hair|E2E Services/, { timeout: 10000 }).should("be.visible");
  });

  it("keeps service creation guarded until editable categories exist", () => {
    cy.intercept("GET", "/api/businesses/mine*", {
      businesses: [mockOwnedBusiness],
      demoPages: [{ slug: DEMO_BUSINESS_SLUG, claimStatus: "owned" }],
      pageLimits: { maxBusinesses: 3, ownedBusinesses: 1, canCreateBusiness: true },
    }).as("myBusinesses");
    cy.visit(`/pages/${DEMO_BUSINESS_SLUG}`, { failOnStatusCode: false });
    cy.waitForAuthenticatedSession();
    cy.wait("@myBusinesses");
    cy.contains("h2", /Catalogue|Каталог/, { timeout: 15000 }).scrollIntoView();

    cy.getCatalogueEditCategoriesButton().click();
    cy.contains('[role="dialog"]', /Service categories|Категории услуг/, {
      timeout: 10000,
    }).within(() => {
      cy.contains("button", /Add category|Добавить категорию/).click();
      cy.get('input[aria-label="Category name"], input[aria-label="Название категории"]')
        .last()
        .clear()
        .type("E2E Services");
      cy.contains("button", /Save categories|Сохранить категории/).click();
    });
    cy.contains("button", /Hair|E2E Services/, { timeout: 10000 }).should("be.visible");

    cy.getCatalogueAddItemButton()
      .should("be.disabled")
      .and("have.attr", "title")
      .and("match", /Add a category first|Сначала добавьте категорию/);
  });
});
