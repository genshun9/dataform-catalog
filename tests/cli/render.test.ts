import { describe, expect, it } from "vitest";
import { DATA_PLACEHOLDER, renderHtml } from "../../src/cli/render.js";
import { normalize } from "../../src/core/normalize.js";
import { catalog } from "../helpers.js";

describe("renderHtml", () => {
  const template = `<html><script id="catalog-data" type="application/json">${DATA_PLACEHOLDER}</script></html>`;

  it("embeds data that survives a round trip without closing the script tag early", () => {
    const html = renderHtml(template, catalog);
    const body = html.slice(html.indexOf(">", html.indexOf("<script")) + 1, html.lastIndexOf("</script>"));
    expect(body).not.toContain("</script>");
    expect(JSON.parse(body)).toEqual(catalog);
  });

  it("does not expand replacement patterns such as $& found in SQL", () => {
    const tricky = normalize(
      { tables: [{ type: "table", target: { database: "p", schema: "s", name: "t" }, query: "SELECT '$&' , '$1'" }] },
      { projectName: "x", generatedAt: "" },
    );
    const html = renderHtml(template, tricky);
    expect(html).toContain("SELECT '$&' , '$1'");
  });

  it("fails loudly when the template has no placeholder", () => {
    expect(() => renderHtml("<html></html>", catalog)).toThrow();
  });
});
