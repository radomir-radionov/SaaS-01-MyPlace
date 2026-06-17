import { skipUnlessAuthRole } from "../support/auth";

describe("Owner catalog management", () => {
  beforeEach(function () {
    if (!skipUnlessAuthRole.call(this, "owner")) return;
    cy.logout();
    cy.loginWithRole("owner").should("eq", true);
  });

  it("opens an owned page workspace when pages exist", () => {
    cy.visit("/pages");
    cy.contains("h1", "Pages").should("be.visible");
    cy.get("body").then(($body) => {
      const workspaceLinks = $body.find(
        'a[href^="/pages/"]:not([href="/pages/"])',
      );
      if (workspaceLinks.length > 0) {
        cy.wrap(workspaceLinks[0]).click();
        cy.url().should("include", "/pages/");
      } else {
        cy.getCreatePageButton().should("be.visible");
      }
    });
  });
});
