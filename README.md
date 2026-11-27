<div align="center">
  <img src="assets/logo.svg" width="128" alt="TypeScale logo">
  <h1>TypeScale MCP</h1>
  <p><strong>Consistent type, thoughtful spacing, responsive interfaces.</strong></p>
  <p>
    <img alt="Node.js 20+" src="https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js&logoColor=white">
    <img alt="MCP stdio" src="https://img.shields.io/badge/MCP-stdio-635bff">
    <img alt="Local computation" src="https://img.shields.io/badge/runtime-local-0f766e">
    <img alt="MIT license" src="https://img.shields.io/badge/license-MIT-blue">
  </p>
</div>

TypeScale MCP calculates fluid typography and layout tokens for interactive applications. Import the CSS variables directly into a web project or use the numeric mapping for a Flutter theme. Its two deterministic tools run locally over the Model Context Protocol's stdio transport.

### Features

- Responsive fluid font sizes for nine typographic roles, from captions to hero headings.
- Spacing, corner radii, control padding and conservative touch-target recommendations.
- English and Arabic typography advice, including RTL direction and font fallback.
- JSON, CSS custom properties, and Flutter-friendly logical-pixel output.
- Read-only MCP tools; no project files are read or written, no network calls are made, no commands are executed.
- Input validation and deterministic numeric output.

### Install

Requires Node.js 20 or newer.

```sh
git clone https://github.com/ahmedsaeed1-eng/typescale-mcp.git
cd typescale-mcp
npm ci
npm test
```

The npm install step obtains dependencies from the package registry; server requests themselves never use a network interface.

### Register with Codex

From the repository directory run:

```sh
codex mcp add typescale -- node /absolute/path/to/typescale-mcp/src/server.js
```

Use the actual absolute path to your checkout. On Windows use the absolute Windows path in quotes if it contains spaces. Run `codex mcp list` to confirm registration.

Equivalent configuration in Codex's MCP settings:

```toml
[mcp_servers.typescale]
command = "node"
args = ["/absolute/path/to/typescale-mcp/src/server.js"]
```

The command starts an MCP service communicating on stdin/stdout. It is not an interactive terminal prompt.

### Available MCP tools

| Name | Purpose |
|---|---|
| `generate_design_tokens` | Generate fluid typography, spacing, radii, target sizes and layout tokens |
| `typography_recommendations` | Return typography and direction guidance for an English or Arabic interface |

Example prompt for Codex:

> Use TypeScale to generate Arabic RTL design tokens at 360–1440px viewport widths. Keep body text readable and controls comfortable. Show CSS variables and the Flutter mapping.

Example arguments for `generate_design_tokens`:

```json
{"locale":"ar","baseMin":16,"baseMax":18,"ratioMin":1.15,"ratioMax":1.25,"viewportMin":360,"viewportMax":1440,"spacingUnit":4,"density":"comfortable","format":"all"}
```

| Parameter | Accepted range or value | Default |
|---|---|---|
| baseMin / baseMax | 14–24 px; max >= min | 16 / 18 |
| ratioMin / ratioMax | 1.01–1.333; max >= min | 1.15 / 1.25 |
| viewportMin | 280–1440 px, integer | 360 |
| viewportMax | 320–2560 px, integer, > min | 1440 |
| spacingUnit | 2–8 px, integer | 4 |
| density | compact, comfortable | comfortable |
| locale | en, ar | en |
| format | json, css, flutter, all | all |

All inputs are optional. The recommendation tool accepts `locale` only.

### Browser integration

Use the returned CSS custom property definitions, then reference them in project styles:

```css
body {
  font-family: var(--font-family);
  font-size: var(--type-body);
  line-height: var(--line-height-body);
}
h1 {
  font-size: var(--type-h1);
  line-height: var(--line-height-heading);
}
button {
  min-block-size: var(--touch-recommended);
  padding-block: var(--control-padding-block);
  padding-inline: var(--control-padding-inline);
}
```

Set `lang="ar"` and `dir="rtl"` on the relevant Arabic document or subtree. The tool provides tokens only; this CSS does not apply itself.

### Computation and limits

Font sizes scale geometrically at both viewport bounds, then interpolate using CSS `clamp()`. The smallest caption is bounded at a 12px design size; scale roles may intentionally coincide in low-ratio designs. A user-configurable browser root font size changes the interpretation of rem units; do not override it to force the example baseline.

The Flutter mapping is JSON with min/max logical-pixel font sizes and line-height multipliers. Applications must apply responsive interpolation themselves and respect platform text scaling. No actual Flutter source is generated.

Targets of 44px and 48px are recommended design defaults, not guarantees of accessibility. Test the rendered interface for contrast, text zoom, hit areas, wrapping and multilingual glyphs. Font stacks are suggestions, not distributed font files. No browser, font or rendered layout measurement is performed.

### Development

```sh
npm test
```

The suite tests deterministic calculations, range validation, Arabic guidance, format outputs, target sizes, and both tools via the official MCP client and a real stdio connection. CI is configured for Node 20 and 22 across Linux, macOS and Windows.

### License

MIT. See [LICENSE](LICENSE) and [THIRD_PARTY.md](THIRD_PARTY.md).
