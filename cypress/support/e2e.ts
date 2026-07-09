import "./commands";

const cookieConsentPayload = {
  version: 1,
  updatedAt: "2026-07-08T00:00:00.000Z",
  categories: { necessary: true, analytics: false, marketing: false },
};

// Persist consent before each app document loads so the banner never covers content.
Cypress.on("window:before:load", (win) => {
  win.localStorage.setItem(
    "myplace-cookie-consent",
    JSON.stringify(cookieConsentPayload),
  );
});

// Sidebar nav is `lg:flex`; default Cypress width (1000px) only shows the mobile sheet.
beforeEach(() => {
  cy.viewport(1280, 800);
  cy.setCookie(
    "myplace_cookie_consent",
    encodeURIComponent(JSON.stringify(cookieConsentPayload)),
  );
});
