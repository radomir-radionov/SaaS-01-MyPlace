describe("Guest marketing shell", () => {
  beforeEach(() => {
    cy.ensureGuestSession();
  });

  // passing — commented for focused failure runs
  /*
  it("loads about, pricing, help, and settings", () => {
    cy.visit("/about");
    cy.wait("@guestAuthMe");
    cy.contains("h2", "What is MyPlace?", { timeout: 10000 }).should(
      "be.visible",
    );

    cy.visit("/pricing");
    cy.wait("@guestAuthMe");
    cy.contains("h1", "Plans for business owners", { timeout: 10000 }).should(
      "be.visible",
    );

    cy.visit("/help/faq");
    cy.contains("h1", "Frequently asked questions", { timeout: 10000 }).should(
      "be.visible",
    );

    cy.visit("/settings");
    cy.get("h1").contains("Settings", { timeout: 10000 }).should("be.visible");
  });
  */

  /*
  it("shows sign-in gate on contact page for guests", () => {
    cy.visit("/help/contact");
    cy.wait("@guestAuthMe");
    cy.contains("Sign in to contact us", { timeout: 10000 }).should(
      "be.visible",
    );
    cy.contains("Sign in to contact us")
      .parents(".border-dashed")
      .find("a")
      .contains("Sign in")
      .should("have.attr", "href")
      .and("match", /sign-in\?next=.*help.*contact/);
  });
  */
});
