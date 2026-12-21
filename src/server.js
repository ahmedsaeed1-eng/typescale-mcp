#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import {
  buildTokens,
  previewTypography,
  formatCss,
  formatFlutter,
  typographyAdvice,
  defaults,
} from "./tokens.js";

const server = new McpServer({ name: "typescale-mcp", version: "0.1.1" });
const locale = z.enum(["en", "ar"]).default("en");
const parameters = {
  baseMin: z.number().min(14).max(24).default(defaults.baseMin),
  baseMax: z.number().min(14).max(24).default(defaults.baseMax),
  ratioMin: z.number().min(1.01).max(1.333).default(defaults.ratioMin),
  ratioMax: z.number().min(1.01).max(1.333).default(defaults.ratioMax),
  viewportMin: z
    .number()
    .int()
    .min(280)
    .max(1440)
    .default(defaults.viewportMin),
  viewportMax: z
    .number()
    .int()
    .min(320)
    .max(2560)
    .default(defaults.viewportMax),
  spacingUnit: z.number().int().min(2).max(8).default(defaults.spacingUnit),
  density: z.enum(["compact", "comfortable"]).default(defaults.density),
  locale,
};
const result = (value) => ({
  content: [{ type: "text", text: JSON.stringify(value, null, 2) }],
  structuredContent: value,
});
const annotations = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};

server.registerTool(
  "generate_design_tokens",
  {
    description:
      "Generate fluid CSS typography, spacing, radius, touch-target and platform design tokens. All settings optional.",
    annotations,
    inputSchema: {
      ...parameters,
      previewWidths: z
        .array(z.number().int().min(1).max(10000))
        .min(1)
        .max(12)
        .optional(),
      format: z.enum(["json", "css", "flutter", "all"]).default("all"),
    },
  },
  (args) => {
    try {
      const { format, previewWidths, ...settings } = args;
      const tokens = buildTokens(settings);
      const outputs = {};
      if (format === "json" || format === "all") outputs.tokens = tokens;
      if (format === "css" || format === "all") outputs.css = formatCss(tokens);
      if (format === "flutter" || format === "all")
        outputs.flutter = formatFlutter(tokens);
      if (previewWidths)
        outputs.preview = previewTypography(tokens, previewWidths);
      return result(outputs);
    } catch (error) {
      return {
        isError: true,
        content: [{ type: "text", text: error.message }],
      };
    }
  },
);
server.registerTool(
  "typography_recommendations",
  {
    description:
      "Get English or Arabic interface font fallback, RTL and typography guidance.",
    annotations,
    inputSchema: { locale },
  },
  (args) => result(typographyAdvice(args.locale)),
);

await server.connect(new StdioServerTransport());
