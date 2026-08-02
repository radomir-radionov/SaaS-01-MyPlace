describe("Guest marketing shell", () => {
  beforeEach(() => {
    cy.ensureGuestSession();
  });

  it("loads about, pricing, help, and settings", () => {
    cy.visit("/about");
    cy.contains(/What is MyPlace\?|Что вы получаете/, {
      timeout: 10000,
    }).should("be.visible");

    cy.visit("/pricing");
    cy.contains("h1", /Plans for business owners|Тарифы для владельцев бизнеса/, {
      timeout: 10000,
    }).should("be.visible");

    cy.visit("/help/faq");
    cy.contains("h1", /Frequently asked questions|Частые вопросы/, {
      timeout: 10000,
    }).should("be.visible");

    cy.visit("/settings");
    cy.get("h1")
      .contains(/Settings|Настройки/, { timeout: 10000 })
      .should("be.visible");
  });

  it("shows sign-in gate on contact page for guests", () => {
    cy.visit("/help/contact");
    cy.contains(/Sign in to contact us|Войдите, чтобы написать нам/, {
      timeout: 10000,
    }).should("be.visible");
    cy.contains("a", /Sign in|Войти/)
      .should("have.attr", "href")
      .and("eq", "/sign-in");
  });
});
