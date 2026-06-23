import { describe, expect, test } from "vitest";

import { getCatalogueEditActionsVisibility } from "@/domains/business/components/catalogue-edit-actions";

describe("getCatalogueEditActionsVisibility", () => {
  test("shows both add buttons in editable workspace", () => {
    const visibility = getCatalogueEditActionsVisibility({
      manageCategoriesLabel: "Edit categories",
      addLabel: "Add service",
      onManageCategories: () => {},
    });

    expect(visibility.showCategory).toBe(true);
    expect(visibility.showItem).toBe(true);
  });

  test("keeps add-item button when category handler is missing", () => {
    const visibility = getCatalogueEditActionsVisibility({
      addLabel: "Add product",
    });

    expect(visibility.showCategory).toBe(false);
    expect(visibility.showItem).toBe(true);
  });

  test("hides add buttons when labels are missing", () => {
    const visibility = getCatalogueEditActionsVisibility({
      onManageCategories: () => {},
    });

    expect(visibility.showCategory).toBe(false);
    expect(visibility.showItem).toBe(false);
  });
});
