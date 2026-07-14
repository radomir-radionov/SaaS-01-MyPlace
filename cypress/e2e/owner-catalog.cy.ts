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
    cy.intercept("GET", "/api/businesses/mine", {
      businesses: [mockOwnedBusiness],
      demoPages: [
        { slug: "demo-salon", claimStatus: "available" },
        { slug: "demo-tattoo", claimStatus: "available" },
        { slug: "demo-craftsman", claimStatus: "available" },
      ],
      subscription: null,
    }).as("myBusinesses");

    cy.visit("/pages");
    cy.waitForAuthenticatedSession();
    cy.wait("@myBusinesses");
    cy.contains("h1", "Pages").should("be.visible");
    cy.contains("Mock Owner Page").should("be.visible");
    cy.get(`a[href="/pages/${mockOwnedBusiness.slug}"]`).should("exist");
  });

  it("always shows catalogue add buttons in the page workspace editor", () => {
    cy.intercept("GET", "/api/businesses/mine", {
      businesses: [mockOwnedBusiness],
      demoPages: [{ slug: DEMO_BUSINESS_SLUG, claimStatus: "owned" }],
      subscription: null,
    }).as("myBusinesses");

    cy.visit(`/pages/${DEMO_BUSINESS_SLUG}`, { failOnStatusCode: false });
    cy.waitForAuthenticatedSession();
    cy.wait("@myBusinesses");

    cy.contains("h2", "Catalogue", { timeout: 15000 })
      .scrollIntoView()
      .should("be.visible");
    cy.getCatalogueEditCategoriesButton()
      .should("be.visible")
      .and("have.attr", "aria-label", "Edit categories");
    cy.getCatalogueAddItemButton()
      .should("be.visible")
      .and("have.attr", "aria-label", "Add service");

    cy.contains('[role="tab"]', "Products").click();
    cy.getCatalogueEditCategoriesButton().should("be.visible");
    cy.getCatalogueAddItemButton()
      .should("be.visible")
      .and("have.attr", "aria-label", "Add product");
  });
});
