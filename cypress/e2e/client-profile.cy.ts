import { skipUnlessAuthRole } from "../support/auth";

describe("Client profile flows", () => {
  beforeEach(function () {
    if (!skipUnlessAuthRole.call(this, "client")) return;
    cy.logout();
    cy.loginWithRole("client").should("eq", true);
  });

  it("opens profile settings", () => {
    cy.visit("/profile");
    cy.contains("h1", "Profile").should("be.visible");
  });

  it("submits a support contact message", () => {
    cy.intercept("POST", "/api/marketing/contact").as("contact");

    cy.waitForAuthenticatedSession();
    cy.visit("/help/contact");
    cy.get("#help-contact-message", { timeout: 15000 }).type(
      "E2E test message from automated client flow.",
    );
    cy.contains("button", "Send message").click();
    cy.wait("@contact")
      .its("response.statusCode")
      .should("be.oneOf", [200, 503]);
  });

  it("redirects clients away from owner pricing", () => {
    cy.waitForAuthenticatedSession();
    cy.visit("/pricing", { failOnStatusCode: false });
    cy.location("pathname", { timeout: 20000 }).should("eq", "/");
  });
});
