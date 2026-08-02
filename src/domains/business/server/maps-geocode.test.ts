import { describe, expect, test } from "vitest";

import {
  formattedAddressFromNominatimResult,
  localityFromNominatimAddress,
} from "@/domains/business/server/maps-geocode";

describe("localityFromNominatimAddress", () => {
  test("prefers city over county", () => {
    expect(
      localityFromNominatimAddress({
        city: "Минск",
        county: "Minsk Region",
      }),
    ).toBe("Минск");
  });
});

describe("formattedAddressFromNominatimResult", () => {
  test("returns empty when Nominatim reports an error", () => {
    expect(formattedAddressFromNominatimResult({ error: "Unable to geocode" }))
      .toBe("");
  });

  test("uses display_name when present", () => {
    expect(
      formattedAddressFromNominatimResult({
        display_name: "Красная площадь, Москва, Россия",
      }),
    ).toBe("Красная площадь, Москва, Россия");
  });

  test("builds a label from address parts when display_name is missing", () => {
    expect(
      formattedAddressFromNominatimResult({
        address: {
          road: "проспект Независимости",
          house_number: "10",
          city: "Минск",
          country: "Беларусь",
        },
      }),
    ).toBe("проспект Независимости 10, Минск, Беларусь");
  });
});
