import { describe, it, expect } from "vitest";
import { editorText, parseCountries, serializeCountries } from "@/lib/plan-editor";

describe("plan editor language and country rules", () => {
  const plan = { title: "Русский", description: "Описание", badge: "", features: "", countries: "", translations: { tr: { title: "Türkçe" } } };
  it("never borrows Russian text for another language in the editor", () => {
    expect(editorText(plan, "tr", "title")).toBe("Türkçe");
    expect(editorText(plan, "tr", "description")).toBe("");
    expect(editorText(plan, "en", "title")).toBe("");
  });
  it("preserves an explicitly cleared translation", () => {
    expect(editorText({ ...plan, translations: { ru: { title: "" } } }, "ru", "title")).toBe("");
  });
  it("keeps flags separate from multiword country names", () => {
    expect(parseCountries("United Kingdom, 🇹🇲 Türkmenistan")).toEqual([{ flag: "🌐", name: "United Kingdom" }, { flag: "🇹🇲", name: "Türkmenistan" }]);
  });
  it("only saves completed country rows", () => {
    expect(serializeCountries([{ flag: "🌐", name: "" }, { flag: "🇷🇺", name: " Russia " }])).toBe("🇷🇺 Russia");
  });
});