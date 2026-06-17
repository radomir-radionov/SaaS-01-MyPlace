import { skipUnlessAuthRole } from "../support/auth";
import { demoBusinessPath } from "../support/constants";

const mockServices = [
  {
    id: 9001,
    businessId: 1,
    name: "Mock espresso tasting",
    description: "Deterministic catalogue item for the message action.",
    price: "25",
    currency: "USD",
    category: "Coffee",
    image: null,
    images: [],
    active: true,
    sortOrder: 0,
    averageRating: null,
    reviewCount: 0,
  },
];

const mockClientUser = {
  id: "e2e-client-user",
  email: "client@example.com",
  user_metadata: { account_kind: "client" },
  created_at: "2026-01-01T00:00:00.000Z",
  role: "client",
  subscriptionTier: "free",
};

const mockBusiness = {
  id: 1,
  slug: "demo-cafe",
  name: "Demo Cafe",
  email: "demo@example.com",
  description: "Mocked business page for client messaging.",
  category: "Food",
  address: "123 Main St",
  phone: "+1 555 0100",
  businessHours: null,
  logo: null,
  banner: null,
  instagram: null,
  telegram: null,
  socialLinks: null,
  catalogCategories: { services: ["Coffee"], products: [] },
  pageActive: true,
};

describe("Client messaging flows", () => {
  beforeEach(function () {
    if (!skipUnlessAuthRole.call(this, "client")) return;
    cy.logout();
    cy.clearConsumerStorage();
    cy.loginWithRole("client").should("eq", true);
  });

  // passing — commented for focused failure runs
  /*
  it("opens requests workspace from the business message action", () => {
    cy.intercept("GET", "/api/auth/me", { user: mockClientUser }).as("authMe");
    cy.intercept("GET", "/api/businesses/slug/demo-cafe", mockBusiness).as(
      "business",
    );
    cy.intercept("GET", "/api/services*", mockServices).as("services");
    cy.intercept("GET", "/api/products*", []).as("products");

    cy.visit(demoBusinessPath(), {
      failOnStatusCode: false,
      onBeforeLoad(win) {
        for (const key of Object.keys(win.localStorage)) {
          if (key.startsWith("myplace-")) {
            win.localStorage.removeItem(key);
          }
        }
      },
    });
    cy.wait("@authMe");
    cy.wait("@business");
    cy.wait("@services", { timeout: 15000 });
    cy.wait("@products", { timeout: 15000 });
    cy.contains("Mock espresso tasting", { timeout: 15000 }).should("exist");
    cy.get('button[aria-label="Message"]', { timeout: 15000 })
      .should("be.visible")
      .and("be.enabled")
      .click();

    cy.location("pathname", { timeout: 15000 }).should("eq", "/requests");
    cy.location("search").should("include", "item=");
  });
  */
});
