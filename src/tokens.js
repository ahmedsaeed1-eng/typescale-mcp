/**
 * TypeScale: deterministic typography and spacing for UI projects.
 * Numeric scale calculations are independent of any rendering environment.
 */
const rounded = (n, digits = 3) => Number(n.toFixed(digits));
const px = (n) => `${rounded(n)}px`;
const rem = (n) => `${rounded(n / 16, 5)}rem`;

export const defaults = Object.freeze({
  baseMin: 16,
  baseMax: 18,
  ratioMin: 1.15,
  ratioMax: 1.25,
  viewportMin: 360,
  viewportMax: 1440,
  spacingUnit: 4,
  locale: "en",
  density: "comfortable",
});

export function fluidValue(min, max, viewMin, viewMax) {
  if (
    ![min, max, viewMin, viewMax].every(Number.isFinite) ||
    min < 0 ||
    max < 0 ||
    viewMin <= 0 ||
    viewMax <= 0
  ) {
    throw new RangeError(
      "Fluid range values must be finite positive viewport sizes and nonnegative font sizes.",
    );
  }
  if (min > max || viewMin >= viewMax)
    throw new RangeError("Ranges must be ascending.");
  if (min === max) return rem(min);
  const slope = (max - min) / (viewMax - viewMin);
  const intercept = min - slope * viewMin;
  const sign = slope < 0 ? "-" : "+";
  return `clamp(${rem(min)}, calc(${rem(intercept)} ${sign} ${rounded(Math.abs(slope) * 100, 5)}vw), ${rem(max)})`;
}

export function typographyAdvice(locale = "en") {
  if (!["en", "ar"].includes(locale))
    throw new RangeError("locale must be en or ar");
  const arabic = locale === "ar";
  return {
    locale,
    direction: arabic ? "rtl" : "ltr",
    langAttribute: locale,
    fontFamily: arabic
      ? '"Noto Sans Arabic", Tahoma, Arial, sans-serif'
      : 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif',
    bodyLineHeight: arabic ? 1.75 : 1.55,
    headingLineHeight: arabic ? 1.45 : 1.2,
    bodyMaxInlineSize: arabic ? "60ch" : "68ch",
    letterSpacing: "normal",
    notes: [
      "Font stacks are fallback suggestions, not bundled fonts. Verify available glyphs and test the actual rendered font.",
      ...(arabic
        ? [
            "Set lang=ar and dir=rtl in the document or appropriate subtree.",
            "Prefer logical padding, margin and alignment. Do not apply character spacing to cursive Arabic text.",
            "Check diacritics, mixed-direction numerals and text expansion on real devices.",
          ]
        : [
            "Use adequate line height and avoid letter spacing on long paragraphs.",
            "Check wrapping, text zoom and font fallback in supported browsers.",
          ]),
      "Use semantic headings independent of font size.",
      "These tokens do not establish accessibility compliance; test contrast, text zoom, and hit areas.",
    ],
  };
}

export function buildTokens(input = {}) {
  if (input === null || typeof input !== "object" || Array.isArray(input))
    throw new TypeError("Token settings must be an object.");
  if (Object.keys(input).some((key) => !Object.hasOwn(defaults, key)))
    throw new TypeError("Unknown token setting.");
  const o = { ...defaults, ...input };
  const ranges = {
    baseMin: [14, 24, false],
    baseMax: [14, 24, false],
    ratioMin: [1.01, 1.333, false],
    ratioMax: [1.01, 1.333, false],
    viewportMin: [280, 1440, true],
    viewportMax: [320, 2560, true],
    spacingUnit: [2, 8, true],
  };
  for (const [key, [min, max, integer]] of Object.entries(ranges)) {
    const value = o[key];
    if (
      !Number.isFinite(value) ||
      value < min ||
      value > max ||
      (integer && !Number.isInteger(value))
    ) {
      throw new RangeError(
        `${key} must be ${integer ? "an integer" : "a number"} between ${min} and ${max}.`,
      );
    }
  }
  if (!["compact", "comfortable"].includes(o.density))
    throw new RangeError("density must be compact or comfortable");
  if (o.viewportMax <= o.viewportMin)
    throw new RangeError("viewportMax must exceed viewportMin");
  if (o.baseMax < o.baseMin)
    throw new RangeError("baseMax must be at least baseMin");
  if (o.ratioMax < o.ratioMin)
    throw new RangeError("ratioMax must be at least ratioMin");
  const steps = [
    ["caption", -2],
    ["small", -1],
    ["body", 0],
    ["h6", 1],
    ["h5", 2],
    ["h4", 3],
    ["h3", 4],
    ["h2", 5],
    ["h1", 6],
  ];
  const fonts = Object.fromEntries(
    steps.map(([name, step]) => {
      const start = Math.max(12, rounded(o.baseMin * o.ratioMin ** step));
      const end = Math.max(start, rounded(o.baseMax * o.ratioMax ** step));
      return [
        name,
        {
          minPx: start,
          maxPx: end,
          css: fluidValue(start, end, o.viewportMin, o.viewportMax),
        },
      ];
    }),
  );
  const spacing = Object.fromEntries(
    [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20].map((n) => [
      `space-${n}`,
      o.spacingUnit * n,
    ]),
  );
  const radii = {
    none: 0,
    sm: o.spacingUnit,
    md: o.spacingUnit * 2,
    lg: o.spacingUnit * 3,
    xl: o.spacingUnit * 4,
    pill: 9999,
  };
  // Deliberately retain the same touch target in compact layouts.
  const touch = { minimum: 44, recommended: 48 };
  const layout = {
    controlPaddingBlock: o.spacingUnit * (o.density === "compact" ? 2 : 3),
    controlPaddingInline: o.spacingUnit * 4,
    contentGap: o.spacingUnit * (o.density === "compact" ? 4 : 6),
  };
  const advice = typographyAdvice(o.locale);
  return {
    version: "1.0",
    units: "px",
    viewport: { min: o.viewportMin, max: o.viewportMax },
    fonts,
    spacing,
    radii,
    touch,
    layout,
    typography: advice,
    caveats: [
      "CSS rem values use a design baseline of 16 CSS pixels per rem; do not force the user's root font size.",
      "Fluid sizes interpolate at the supplied viewport bounds when 1rem is 16px. The rem component respects user font settings.",
      "Flutter mappings are numeric logical-pixel design values, not a replacement for OS text scaling.",
    ],
  };
}

export function formatCss(tokens) {
  const lines = [
    ...Object.entries(tokens.fonts).map(([k, v]) => `  --type-${k}: ${v.css};`),
    ...Object.entries(tokens.spacing).map(([k, v]) => `  --${k}: ${rem(v)};`),
    ...Object.entries(tokens.radii).map(
      ([k, v]) => `  --radius-${k}: ${px(v)};`,
    ),
    ...Object.entries(tokens.touch).map(
      ([k, v]) => `  --touch-${k}: ${px(v)};`,
    ),
    `  --control-padding-block: ${rem(tokens.layout.controlPaddingBlock)};`,
    `  --control-padding-inline: ${rem(tokens.layout.controlPaddingInline)};`,
    `  --content-gap: ${rem(tokens.layout.contentGap)};`,
    `  --font-family: ${tokens.typography.fontFamily};`,
    `  --line-height-body: ${tokens.typography.bodyLineHeight};`,
    `  --line-height-heading: ${tokens.typography.headingLineHeight};`,
    `  --body-max-inline-size: ${tokens.typography.bodyMaxInlineSize};`,
  ];
  return `:root {\n${lines.join("\n")}\n}\n`;
}

export function formatFlutter(tokens) {
  const textStyles = Object.fromEntries(
    Object.entries(tokens.fonts).map(([k, v]) => [
      k,
      {
        minFontSize: v.minPx,
        maxFontSize: v.maxPx,
        height: k.startsWith("h")
          ? tokens.typography.headingLineHeight
          : tokens.typography.bodyLineHeight,
      },
    ]),
  );
  return {
    unit: "logical pixels",
    viewport: tokens.viewport,
    textStyles,
    spacing: tokens.spacing,
    borderRadii: tokens.radii,
    minTouchTarget: tokens.touch.minimum,
    recommendedTouchTarget: tokens.touch.recommended,
    layout: tokens.layout,
    textDirection: tokens.typography.direction,
    notes: [
      "Use MediaQuery textScaler and responsive width; map values to Flutter TextStyle without suppressing system text scaling.",
      "Flutter font families depend on app assets and platform fonts; CSS fallback syntax is not supported.",
    ],
  };
}

// Model the CSS clamp at the documented 16px rem baseline without a browser.
export function previewTypography(tokens, widths) {
  if (
    !Array.isArray(widths) ||
    widths.length < 1 ||
    widths.length > 12 ||
    widths.some(
      (width) => !Number.isInteger(width) || width < 1 || width > 10000,
    )
  ) {
    throw new RangeError(
      "Provide 1–12 integer viewport widths from 1 to 10000.",
    );
  }
  const { min, max } = tokens.viewport;
  return {
    baselineRemPx: 16,
    samples: widths.map((widthPx) => {
      const fraction = Math.max(0, Math.min(1, (widthPx - min) / (max - min)));
      return {
        widthPx,
        fontSizesPx: Object.fromEntries(
          Object.entries(tokens.fonts).map(([role, { minPx, maxPx }]) => [
            role,
            rounded(minPx + (maxPx - minPx) * fraction),
          ]),
        ),
      };
    }),
  };
}
