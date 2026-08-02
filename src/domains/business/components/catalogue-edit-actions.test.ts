import { describe, expect, test } from "vitest";

import {
  CATALOGUE_ADD_ITEM_BTN,
  CATALOGUE_EDIT_CATEGORIES_BTN,
} from "@/domains/business/components/catalogue-edit-actions";

describe("catalogue edit action hooks", () => {
  test("keeps Cypress data-cy selectors stable", () => {
    expect(CATALOGUE_EDIT_CATEGORIES_BTN).toBe("catalog-edit-categories-btn");
    expect(CATALOGUE_ADD_ITEM_BTN).toBe("catalog-add-item-btn");
  });
});
