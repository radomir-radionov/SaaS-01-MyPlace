import {
  assertAuthCredentialsInCi,
  authEnvKeys,
  type AuthRole,
} from "./auth";

Cypress.Commands.add("loginWithRole", (role: AuthRole) => {
  const { emailKey, passwordKey } = authEnvKeys(role);

  return cy.env([emailKey, passwordKey]).then((env) => {
    const email = env[emailKey];
    const password = env[passwordKey];

    if (!email || !password) {
      if (Cypress.expose("CI") && !Cypress.expose("E2E_SKIP_AUTH")) {
        throw new Error(`Missing E2E credentials for ${role} in CI`);
      }
      cy.log(`Skipping login: missing ${role} E2E credentials`);
      return cy.wrap(false, { log: false });
    }

    // Cloudflare Turnstile always-pass dummy token (works with test secret
    // `1x0000000000000000000000000000000AA`). CI also sets TURNSTILE_ENABLED=false.
    const turnstileToken = "XXXX.DUMMY.TOKEN.XXXX";

    return cy
      .request({
        method: "POST",
        url: "/api/auth/sign-in-password",
        headers: {
          Origin: Cypress.config("baseUrl") || "http://localhost:3000",
        },
        body: { email, password, turnstileToken },
        failOnStatusCode: false,
      })
      .then((response) => {
        const ok = response.status === 200;
        if (!ok) {
          const detail =
            typeof response.body === "object" && response.body !== null
              ? JSON.stringify(response.body)
              : String(response.body ?? "");
          cy.log(
            `Login failed for ${role}: status ${response.status}${detail ? ` — ${detail}` : ""}`,
          );
        }
        return cy.wrap(ok, { log: false });
      });
  });
});

Cypress.Commands.add("logout", () => {
  cy.request({
    method: "POST",
    url: "/api/auth/sign-out",
    failOnStatusCode: false,
  });
});

/** Clears server session and stubs `/api/auth/me` as guest for stable guest-only specs. */
Cypress.Commands.add("ensureGuestSession", () => {
  cy.logout();
  cy.intercept("GET", "**/api/auth/me*", {
    statusCode: 200,
    body: { user: null, needsPrivacyConsent: false },
  }).as("guestAuthMe");
  cy.request("/api/auth/me").its("body.user").should("be.null");
});

/** Dismiss cookie banner so it cannot cover page content in headed/CI runs. */
Cypress.Commands.add("dismissCookieConsent", () => {
  cy.window().then((win) => {
    const consent = {
      version: 1,
      updatedAt: new Date().toISOString(),
      categories: { necessary: true, analytics: false, marketing: false },
    };
    win.localStorage.setItem(
      "myplace-cookie-consent",
      JSON.stringify(consent),
    );
    const value = encodeURIComponent(JSON.stringify(consent));
    win.document.cookie = `myplace_cookie_consent=${value}; Max-Age=31536000; Path=/; SameSite=Lax`;
  });
});

Cypress.Commands.add("clearConsumerStorage", () => {
  cy.window().then((win) => {
    for (const key of Object.keys(win.localStorage)) {
      if (key.startsWith("myplace-") && key !== "myplace-cookie-consent") {
        win.localStorage.removeItem(key);
      }
    }
  });
});

Cypress.Commands.add("requireAuthInCi", (role: AuthRole) => {
  assertAuthCredentialsInCi(role);
});

/** Icon-only create tile on `/pages` (label is `aria-label`, not visible text). */
Cypress.Commands.add("getCreatePageButton", () => {
  return cy.get('button[aria-label="Create new page"]');
});

/** Clicks Follow when needed, then asserts the Following state. */
Cypress.Commands.add("followBusinessOnPage", () => {
  cy.contains("h2", "Catalogue", { timeout: 15000 }).should("be.visible");
  cy.get('button[aria-label="Follow"], button[aria-label="Following"]', {
    timeout: 15000,
  })
    .filter(":visible")
    .first()
    .should("be.visible")
    .then(($btn) => {
      const label = $btn.attr("aria-label") ?? "";
      if (label === "Follow") {
        cy.wrap($btn).click();
        cy.get('button[aria-label="Following"]', { timeout: 15000 }).should(
          "be.visible",
        );
      }
    });
});

/** Opens the first catalogue item on a loaded business page. */
Cypress.Commands.add("openFirstCatalogueItem", () => {
  cy.contains("Catalogue").should("be.visible");
  cy.get(".scroll-mt-20.grid .business-card", { timeout: 15000 }).should(
    "have.length.at.least",
    1,
  );
  cy.get(".scroll-mt-20.grid .business-card").first().as("firstCatalogueCard");
  cy.get("@firstCatalogueCard").scrollIntoView().click({ force: true });
  cy.get('[role="dialog"]', { timeout: 10000 }).should("be.visible");
});

/** Request CTA inside the open catalogue item dialog. */
Cypress.Commands.add("clickRequestInCatalogueDialog", () => {
  cy.get('[role="dialog"]').within(() => {
    cy.contains("button", /^Request$/).click();
  });
});

function visitPathname(url: string): string {
  const withoutQuery = url.split("?")[0] || "/";
  if (withoutQuery.startsWith("http")) {
    return new URL(withoutQuery).pathname;
  }
  return withoutQuery;
}

/** Stops infinite catalog scroll from issuing extra paginated API calls in E2E. */
Cypress.Commands.add("stubCatalogInfinitePagination", () => {
  const stopFollowUpPages = (req: { url: string; reply: (r: object) => void; continue: () => void }) => {
    const offset = Number(new URL(req.url).searchParams.get("offset") ?? "0");
    if (offset > 0) {
      req.reply({ statusCode: 200, body: [] });
      return;
    }
    req.continue();
  };

  cy.intercept("GET", "**/api/services?businessId=*&limit=*&offset=*", stopFollowUpPages);
  cy.intercept("GET", "**/api/products?businessId=*&limit=*&offset=*", stopFollowUpPages);
});

/** Visit a route and wait until auth is applied in the browser UI. */
Cypress.Commands.add(
  "visitWithAuth",
  (url: string, options?: Partial<Cypress.VisitOptions>) => {
    cy.visit(url, options);
    cy.waitForAuthenticatedSession();

    const pathname = visitPathname(url);
    if (pathname.startsWith("/business/")) {
      cy.waitForCatalogueConsumerActions();
    }
  },
);

/** Waits until the server session is reflected in signed-in chrome. */
Cypress.Commands.add("waitForAuthenticatedSession", () => {
  cy.request("/api/auth/me")
    .its("body.user")
    .should("not.be.null");
  // Shell: profile link. Business ISR pages: guest Sign in CTA until /me resolves.
  cy.get('a[href="/sign-in"], a[href^="/sign-in?"]', { timeout: 20_000 }).should(
    "not.exist",
  );
});

/** Sidebar / nav link by route (locale-agnostic). */
Cypress.Commands.add("clickNavLink", (href: string) => {
  cy.get(`[data-cy="nav-link"][data-nav-href="${href}"]`, { timeout: 15000 })
    .filter(":visible")
    .first()
    .should("be.visible")
    .scrollIntoView()
    .click();

  cy.location("pathname", { timeout: 15000 }).should("eq", href);
});

/** Waits for catalogue cards with consumer actions on a loaded business page. */
Cypress.Commands.add("waitForCatalogueConsumerActions", () => {
  cy.contains("h2", "Catalogue", { timeout: 15000 }).should("be.visible");
  cy.get(".scroll-mt-20.grid .business-card", { timeout: 15000 }).should(
    "have.length.at.least",
    1,
  );
  cy.get('[data-cy="catalog-favorite-btn"]', { timeout: 15000 }).should(
    "have.length.at.least",
    1,
  );
  cy.get('[data-cy="catalog-request-btn"]', { timeout: 15000 }).should(
    "have.length.at.least",
    1,
  );
});

/** First catalogue card request CTA on a loaded business page. */
Cypress.Commands.add("clickFirstCatalogueRequest", () => {
  cy.intercept("GET", /\/api\/businesses\/\d+(?:\?.*)?$/).as("requestsBusiness");

  cy.waitForCatalogueConsumerActions();
  cy.get('[data-cy="catalog-request-btn"]')
    .filter(":visible")
    .first()
    .should("be.visible")
    .scrollIntoView()
    .click({ force: true });

  cy.location("pathname", { timeout: 20_000 }).should("eq", "/requests");
  cy.location("search", { timeout: 20_000 }).should("include", "item=");

  cy.wait("@requestsBusiness", { timeout: 20_000 });
});

/** First catalogue card favorites toggle on a loaded business page. */
Cypress.Commands.add("clickFirstCatalogueFavorite", () => {
  cy.waitForCatalogueConsumerActions();
  cy.get('[data-cy="catalog-favorite-btn"]')
    .filter(":visible")
    .first()
    .should("be.visible")
    .click({ force: true });
});

/** Signed-in favorites shell (empty state or populated filters). */
Cypress.Commands.add("assertSignedInFavoritesPage", () => {
  cy.location("pathname", { timeout: 15000 }).should("eq", "/favorites");
  cy.get("body", { timeout: 15000 }).should(($body) => {
    const hasSearch = $body.find("#favorites-search").length > 0;
    const hasEmpty = $body.text().includes("Your favorites list is empty");
    expect(hasSearch || hasEmpty).to.eq(true);
  });
});

/** Signed-in following shell (empty state or populated filters). */
Cypress.Commands.add("assertSignedInFollowingPage", () => {
  cy.location("pathname").should("eq", "/following");
  cy.get("body").should(($body) => {
    const hasSearch = $body.find("#following-search").length > 0;
    const hasEmpty = $body.text().includes("Not following anyone yet");
    expect(hasSearch || hasEmpty).to.eq(true);
  });
});

/** Signed-in requests workspace (`/messages` redirects here). */
Cypress.Commands.add("assertSignedInRequestsPage", () => {
  cy.location("pathname", { timeout: 20_000 }).should("eq", "/requests");
  cy.get("body", { timeout: 20_000 }).should(($body) => {
    const text = $body.text();
    const hasList = text.includes("Your requests");
    const hasEmpty = text.includes("No requests yet");
    expect(hasList || hasEmpty).to.eq(true);
  });
});

/** Icon-only edit-categories control in editable catalogue sections. */
Cypress.Commands.add("getCatalogueEditCategoriesButton", () => {
  return cy.get('[data-cy="catalog-edit-categories-btn"]');
});

/** Icon-only add-item control in editable catalogue sections. */
Cypress.Commands.add("getCatalogueAddItemButton", () => {
  return cy.get('[data-cy="catalog-add-item-btn"]');
});

declare global {
  namespace Cypress {
    interface Chainable {
      loginWithRole(role: AuthRole): Chainable<boolean>;
      logout(): Chainable<void>;
      ensureGuestSession(): Chainable<void>;
      clearConsumerStorage(): Chainable<void>;
      dismissCookieConsent(): Chainable<void>;
      requireAuthInCi(role: AuthRole): Chainable<void>;
      getCreatePageButton(): Chainable<JQuery<HTMLElement>>;
      getCatalogueEditCategoriesButton(): Chainable<JQuery<HTMLElement>>;
      getCatalogueAddItemButton(): Chainable<JQuery<HTMLElement>>;
      followBusinessOnPage(): Chainable<void>;
      openFirstCatalogueItem(): Chainable<void>;
      clickRequestInCatalogueDialog(): Chainable<void>;
      waitForAuthenticatedSession(): Chainable<void>;
      visitWithAuth(
        url: string,
        options?: Partial<Cypress.VisitOptions>,
      ): Chainable<void>;
      stubCatalogInfinitePagination(): Chainable<void>;
      waitForCatalogueConsumerActions(): Chainable<void>;
      clickNavLink(href: string): Chainable<void>;
      clickFirstCatalogueRequest(): Chainable<void>;
      clickFirstCatalogueFavorite(): Chainable<void>;
      assertSignedInFavoritesPage(): Chainable<void>;
      assertSignedInFollowingPage(): Chainable<void>;
      assertSignedInRequestsPage(): Chainable<void>;
    }
  }
}
