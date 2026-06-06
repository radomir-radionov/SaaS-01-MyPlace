import "./commands";

// Sidebar nav is `lg:flex`; default Cypress width (1000px) only shows the mobile sheet.
beforeEach(() => {
  cy.viewport(1280, 800);
});
