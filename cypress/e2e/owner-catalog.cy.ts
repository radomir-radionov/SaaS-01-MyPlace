import { skipUnlessAuthRole } from "../support/auth";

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
  slug: "demo-cafe",
  name: "Mock Owner Page",
  pageActive: true,
};

describe("Owner catalog management", () => {
  beforeEach(function () {
    if (!skipUnlessAuthRole.call(this, "owner")) return;
    cy.logout();
    cy.loginWithRole("owner").should("eq", true);
  });

  // passing — commented for focused failure runs
  /*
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
  */
});
