import { describe, expect, it } from "vitest";
import { FIELD_TOOLTIPS, getGasverbruikTooltip } from "./fieldTooltips";

describe("getGasverbruikTooltip", () => {
  it("returns the default tooltip when no average is available", () => {
    expect(getGasverbruikTooltip(undefined)).toBe(
      FIELD_TOOLTIPS.gasverbruikVveTotaal,
    );
    expect(getGasverbruikTooltip(null)).toBe(
      FIELD_TOOLTIPS.gasverbruikVveTotaal,
    );
  });

  it("adds a rounded postcode average bullet to the list", () => {
    const tooltip = getGasverbruikTooltip(1234.6);
    const list = tooltip.find((block) => block.type === "list");
    expect(list?.type === "list" && list.items.at(-1)).toEqual([
      "In uw postcodegebied is het gemiddelde gasverbruik 1.235 m³ per aansluiting per jaar. U kunt dit vermenigvuldigen met het aantal woningen om het totale gasverbruik van uw VvE in te schatten.",
    ]);
  });
});
