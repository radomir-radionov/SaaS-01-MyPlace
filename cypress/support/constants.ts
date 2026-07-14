/** Shared demo business slug used in E2E and in-memory/seed data. */
export const DEMO_BUSINESS_SLUG = "demo-salon";

export const demoBusinessPath = (suffix = "") =>
  `/business/${DEMO_BUSINESS_SLUG}${suffix}`;
