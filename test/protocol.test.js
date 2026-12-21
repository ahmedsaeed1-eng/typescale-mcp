import test from "node:test";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { fileURLToPath, URL } from "node:url";

test("official MCP client lists and calls server via stdio", async () => {
  const client = new Client({ name: "typescale-test", version: "1.0" });
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [fileURLToPath(new URL("../src/server.js", import.meta.url))],
    stderr: "pipe",
  });
  try {
    await client.connect(transport);
    const { tools } = await client.listTools();
    assert.deepEqual(tools.map((t) => t.name).sort(), [
      "generate_design_tokens",
      "typography_recommendations",
    ]);
    assert.ok(tools.every((t) => t.annotations.readOnlyHint));
    const response = await client.callTool({
      name: "generate_design_tokens",
      arguments: { locale: "ar" },
    });
    assert.equal(response.isError, undefined);
    assert.equal(response.structuredContent.tokens.typography.direction, "rtl");
    assert.match(response.structuredContent.css, /--font-family/);
    const css = await client.callTool({
      name: "generate_design_tokens",
      arguments: { format: "css" },
    });
    assert.deepEqual(Object.keys(css.structuredContent), ["css"]);
    const preview = await client.callTool({
      name: "generate_design_tokens",
      arguments: { format: "css", previewWidths: [360, 900, 1440] },
    });
    assert.deepEqual(Object.keys(preview.structuredContent), [
      "css",
      "preview",
    ]);
    assert.deepEqual(
      preview.structuredContent.preview.samples.map((x) => x.fontSizesPx.body),
      [16, 17, 18],
    );
    const advice = await client.callTool({
      name: "typography_recommendations",
      arguments: { locale: "ar" },
    });
    assert.equal(advice.structuredContent.direction, "rtl");
    const invalid = await client.callTool({
      name: "generate_design_tokens",
      arguments: { viewportMin: 900, viewportMax: 500 },
    });
    assert.equal(invalid.isError, true);
    const outOfBounds = await client.callTool({
      name: "generate_design_tokens",
      arguments: { spacingUnit: 100 },
    });
    assert.equal(outOfBounds.isError, true);
  } finally {
    await client.close();
  }
});
