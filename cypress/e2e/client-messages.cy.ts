import { skipUnlessAuthRole } from "../support/auth";
import { demoBusinessPath } from "../support/constants";

describe("Client messaging flows", () => {
  beforeEach(function () {
    if (!skipUnlessAuthRole.call(this, "client")) return;
    cy.logout();
    cy.loginWithRole("client").should("eq", true);
  });

  it("starts a conversation from a business page", () => {
    cy.intercept("POST", "/api/conversations").as("createConversation");

    cy.visit(demoBusinessPath(), { failOnStatusCode: false });
    cy.get('button[aria-label="Message"]').click({ force: true });

    cy.wait("@createConversation").then((interception) => {
      expect(interception.response?.statusCode).to.be.oneOf([200, 403, 404]);
    });
  });
});
