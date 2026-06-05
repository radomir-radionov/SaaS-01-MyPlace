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
    cy.visit("/help/contact");
    cy.get("#help-contact-message").type(
      "E2E test message from automated client flow.",
    );
    cy.contains("button", "Send message").click();
    cy.contains("Thanks — we received your message", { timeout: 10000 }).should(
      "be.visible",
    );
  });

  it("views pricing as a signed-in user", () => {
    cy.visit("/pricing");
    cy.contains("h1", "Plans for business owners").should("be.visible");
  });
});
