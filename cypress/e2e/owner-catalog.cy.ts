import { skipUnlessAuthRole } from "../support/auth";
import { DEMO_BUSINESS_SLUG } from "../support/constants";

const mockOwnerUser = {
  id: "e2e-owner-user",
  email: "owner@example.com",
  user_metadata: { account_kind: "owner" },
  created_at: "2026-01-01T00:00:00.000Z",
  role: "owner",
  subscriptionTier: "free",
};

const mockOwnedBusiness = {
  businessId: 9101,
  slug: DEMO_BUSINESS_SLUG,
  name: "Mock Owner Page",
  pageActive: true,
};

const mockBusiness = {
  id: 9101,
  slug: DEMO_BUSINESS_SLUG,
  name: "Mock Owner Page",
  email: "owner@example.com",
  description: "Mocked page workspace for catalogue editor controls.",
  category: "Food",
  address: "123 Main St",
  phone: "+1 555 0100",
  businessHours: null,
  logo: null,
  banner: null,
  instagram: null,
  telegram: null,
  socialLinks: null,
  catalogCategories: { services: ["Coffee"], products: ["Retail"] },
  pageActive: true,
};

describe("Owner catalog management", () => {
  beforeEach(function () {
    if (!skipUnlessAuthRole.call(this, "owner")) return;
    cy.logout();
    cy.loginWithRole("owner").should("eq", true);
  });

  it("renders an owned page workspace link when pages exist", () => {
    cy.intercept("GET", "/api/auth/me", { user: mockOwnerUser }).as("authMe");
    cy.intercept("GET", "/api/businesses/mine", {
      businesses: [mockOwnedBusiness],
      demoPage: { slug: "demo-cafe", claimStatus: "available" },
      subscription: null,
    }).as("myBusinesses");

    cy.visit("/pages");
    cy.wait("@authMe");
    cy.wait("@myBusinesses");
    cy.contains("h1", "Pages").should("be.visible");
    cy.contains("Mock Owner Page").should("be.visible");
    cy.get(`a[href="/pages/${mockOwnedBusiness.slug}"]`).should("be.visible");
  });

  it("always shows catalogue add buttons in the page workspace editor", () => {
    cy.intercept("GET", "/api/auth/me", { user: mockOwnerUser }).as("authMe");
    cy.intercept("GET", "/api/businesses/mine", {
      businesses: [mockOwnedBusiness],
      demoPage: { slug: DEMO_BUSINESS_SLUG, claimStatus: "owned" },
      subscription: null,
    }).as("myBusinesses");
    cy.intercept("GET", `/api/businesses/slug/${DEMO_BUSINESS_SLUG}`, mockBusiness).as(
      "business",
    );
    cy.intercept("GET", "/api/services?businessId=*", []).as("services");
    cy.intercept("GET", "/api/products?businessId=*", []).as("products");

    cy.visit(`/pages/${DEMO_BUSINESS_SLUG}`, { failOnStatusCode: false });
    cy.wait("@authMe");
    cy.wait("@myBusinesses");
    cy.wait("@business");
    cy.wait("@services");
    cy.wait("@products");

    cy.contains("h2", "Catalogue", { timeout: 15000 }).should("be.visible");
    cy.getCatalogueAddCategoryButton()
      .should("be.visible")
      .and("have.attr", "aria-label", "Add category");
    cy.getCatalogueAddItemButton()
      .should("be.visible")
      .and("have.attr", "aria-label", "Add service");

    cy.contains('[role="tab"]', "Products").click();
    cy.getCatalogueAddCategoryButton().should("be.visible");
    cy.getCatalogueAddItemButton()
      .should("be.visible")
      .and("have.attr", "aria-label", "Add product");
  });
});
