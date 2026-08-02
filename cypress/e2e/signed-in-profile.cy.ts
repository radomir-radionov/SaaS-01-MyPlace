import { skipUnlessAuthRole } from "../support/auth";

describe("Signed-in profile flows", () => {
  beforeEach(function () {
    if (!skipUnlessAuthRole.call(this, "owner")) return;
    cy.logout();
    cy.loginWithRole("owner").should("eq", true);
  });

  it("opens profile settings", () => {
    cy.visit("/profile");
    cy.location("pathname").should("eq", "/profile");
    cy.contains(/Your profile|Ваш профиль|Name|Имя/, { timeout: 15000 }).should(
      "be.visible",
    );
  });

  it("submits a support contact message", () => {
    cy.intercept("POST", "/api/marketing/contact").as("contact");

    cy.visitWithAuth("/help/contact");
    cy.get("#help-contact-message", { timeout: 20000 })
      .should("be.visible")
      .type("E2E test message from automated owner flow.");
    cy.contains("button", /Send message|Отправить/).click();
    cy.wait("@contact")
      .its("response.statusCode")
      .should("be.oneOf", [200, 503]);
  });
});
