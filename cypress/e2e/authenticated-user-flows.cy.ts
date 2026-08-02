import { skipUnlessAuthRole } from "../support/auth";

describe("Authenticated user flows", () => {
  context("Owner flow", () => {
    beforeEach(function () {
      if (!skipUnlessAuthRole.call(this, "owner")) return;
      cy.logout();
      cy.loginWithRole("owner").should("eq", true);
    });

    it("opens seller workspace pages", () => {
      cy.visit("/pages");
      cy.contains("h1", /Pages|Страницы/).should("be.visible");
      cy.getCreatePageButton().should("be.visible");
    });

    it("creates a page from the pages dialog", () => {
      cy.intercept("POST", "/api/businesses", (req) => {
        expect(req.body.name).to.eq("E2E Draft Studio");
        req.reply({
          statusCode: 200,
          body: {
            id: 9201,
            slug: "e2e-draft-studio",
            name: "E2E Draft Studio",
            email: "owner-e2e-draft-studio@example.com",
            description: "",
            category: "Beauty",
            address: "",
            phone: "",
            businessHours: null,
            logo: null,
            banner: null,
            instagram: null,
            telegram: null,
            socialLinks: null,
            catalogCategories: null,
            pageActive: true,
          },
        });
      }).as("createBusiness");

      cy.visit("/pages");
      cy.document().then((document) => {
        document.body.removeAttribute("data-scroll-locked");
        document.body.style.pointerEvents = "auto";
      });
      cy.getCreatePageButton()
        .trigger("pointerdown", { force: true })
        .trigger("click", { force: true });
      cy.get('[role="dialog"]', { timeout: 10000 }).within(() => {
        cy.get("#create-page-name")
          .should("be.visible")
          .type("E2E Draft Studio");
        cy.contains("button", /Create page|Создать страницу/).click();
      });
      cy.wait("@createBusiness").its("response.statusCode").should("eq", 200);
      cy.location("pathname", { timeout: 15000 }).should(
        "include",
        "/pages/e2e-draft-studio",
      );
    });
  });
});
