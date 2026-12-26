import assert from "node:assert/strict";
import test from "node:test";
import { invitationEventTypes, invitationLocales, offeredEventTypes } from "./draft";
import { catalogueOrder, getInvitationTemplate, invitationTemplates, isInvitationTemplateId, recommendedOrder, templatesFor, templateStyle } from "./templates";

// WCAG 2.x relative luminance and contrast ratio.
function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16) / 255)
    .map((channel) => (channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

test("the registry holds the 22 templates in catalogue order", () => {
  assert.deepEqual(invitationTemplates.map((template) => template.id),
    "botanical editorial minimal night heritage confetti summit campus atlas nikoh cloudlet balloons lullaby frost archa cake neon carnival fireworks snowglobe teddy bowtie".split(" "));
  assert.equal(new Set(invitationTemplates.map((template) => template.id)).size, 22);
  assert.deepEqual(invitationTemplates.map((template) => template.order), Array.from({ length: 22 }, (_, index) => index + 1));
});

test("every template has names and descriptions in uz, ru and en and recommended event types", () => {
  for (const template of invitationTemplates) {
    for (const locale of invitationLocales) {
      assert.ok(template.name[locale].trim(), `${template.id} name.${locale}`);
      assert.ok(template.description[locale].trim(), `${template.id} description.${locale}`);
    }
    assert.ok(invitationEventTypes.includes(template.occasion), `${template.id} occasion`);
  }
});

test("designs are not shared: each belongs to exactly one event type", () => {
  const owned = invitationEventTypes.flatMap((type) => templatesFor(type).map((template) => template.id));
  assert.equal(owned.length, invitationTemplates.length);
  assert.equal(new Set(owned).size, invitationTemplates.length);
  assert.deepEqual(templatesFor("corporate").map((template) => template.id), ["summit"]);
  assert.deepEqual(templatesFor("graduation").map((template) => template.id), ["campus"]);
  assert.deepEqual(templatesFor("wedding").map((template) => template.id), ["botanical", "minimal", "heritage", "atlas", "nikoh"]);
  assert.deepEqual(templatesFor("birthday").map((template) => template.id), ["editorial", "confetti", "cake", "neon", "carnival"]);
  assert.deepEqual(templatesFor("newyear").map((template) => template.id), ["night", "frost", "archa", "fireworks", "snowglobe"]);
  assert.deepEqual(templatesFor("genderparty").map((template) => template.id), ["cloudlet", "balloons", "lullaby", "teddy", "bowtie"]);
});

test("colour tokens are 6-digit hex values", () => {
  const hex = /^#[0-9A-F]{6}$/i;
  for (const template of invitationTemplates) {
    const { deco, ...tokens } = template.tokens;
    for (const [key, value] of Object.entries(tokens)) assert.match(value, hex, `${template.id}.tokens.${key}`);
    for (const value of deco) assert.match(value, hex, `${template.id}.tokens.deco`);
    for (const [key, value] of Object.entries(template.envelope)) {
      if (key !== "sealShape") assert.match(value, hex, `${template.id}.envelope.${key}`);
    }
  }
});

test("text colours meet WCAG AA (spec §3.3)", () => {
  for (const { id, tokens: t } of invitationTemplates) {
    for (const text of ["ink", "muted", "accent"] as const) {
      for (const background of ["bg", "surface", "soft"] as const) {
        const ratio = contrast(t[text], t[background]);
        assert.ok(ratio >= 4.5, `${id}: ${text} on ${background} is ${ratio.toFixed(2)}`);
      }
    }
    assert.ok(contrast(t.accentInk, t.accent) >= 4.5, `${id}: accentInk on accent`);
    assert.ok(contrast(t.heroInk, t.heroBg) >= 4.5, `${id}: heroInk on heroBg`);
    assert.ok(contrast(t.heroAccent, t.heroBg) >= 3, `${id}: heroAccent on heroBg (large text, focus, decoration)`);
  }
});

test("other text pairs used by the templates meet AA", () => {
  const pairs: [string, string, string, number][] = [
    // heritage v2: pomegranate kickers, turquoise ink labels, door hint and seal
    ["heritage pomegranate on bg", "#9E2A2B", "#F6EEDD", 4.5],
    ["heritage pomegranate on niche", "#9E2A2B", "#FFF8E8", 4.5],
    ["heritage pomegranate on soft", "#9E2A2B", "#EFE1C4", 4.5],
    ["heritage turquoise ink on niche", "#0E605D", "#FFF8E8", 4.5],
    ["heritage turquoise ink on soft", "#0E605D", "#EFE1C4", 4.5],
    ["heritage cream on door", "#FFF1CF", "#0F2C5C", 4.5],
    ["heritage seal initials", "#17233F", "#E4A11B", 4.5],
    // editorial v2: paper on ink (countdown, footer) and the vermilion on paper
    ["editorial paper on ink", "#FAF7F1", "#121110", 4.5],
    ["editorial vermilion on paper", "#C0301A", "#FAF7F1", 4.5],
    ["editorial seal initials", "#FFFFFF", "#C0301A", 4.5],
    ["editorial art vermilion on ink", "#E8462A", "#121110", 4.5],
    ["editorial ink on the vermilion cover", "#121110", "#E8462A", 4.5],
    // confetti v2: numerals on the four paper balloons, kicker chip, clock pill, footer
    ["confetti ink on coral balloon", "#23204A", "#FF9488", 4.5],
    ["confetti ink on mint balloon", "#23204A", "#8FD9C1", 4.5],
    ["confetti ink on sunflower", "#23204A", "#FFC233", 4.5],
    ["confetti ink on lilac balloon", "#23204A", "#C3BDF8", 4.5],
    ["confetti cream on ink", "#FFF4E6", "#23204A", 4.5],
    ["confetti sunflower link on ink", "#FFC233", "#23204A", 4.5],
    ["summit graphite on champagne", "#15171C", "#DCC390", 4.5],
    ["summit hero muted", "#B9B3A6", "#101216", 4.5],
    ["summit muted on card", "#B9B3A6", "#1D2027", 4.5],
    ["summit ink on the programme card", "#1B1D22", "#EDE4D0", 4.5],
    ["summit labels on the programme card", "#6B5526", "#EDE4D0", 4.5],
    // campus v2: diploma text, gold ink on parchment, gold on navy, oxblood button
    ["campus ink on the diploma", "#12294A", "#F7EFDA", 4.5],
    ["campus muted on the diploma", "#4F5B6E", "#F7EFDA", 4.5],
    ["campus gold ink on the diploma", "#735516", "#F7EFDA", 4.5],
    ["campus gold ink on bg", "#735516", "#EFE6CF", 4.5],
    ["campus muted on soft", "#4F5B6E", "#E6DABB", 4.5],
    ["campus gold on navy", "#E3BD62", "#102A43", 4.5],
    ["campus year on the ribbon", "#102A43", "#B08A34", 4.5],
    ["campus white on oxblood", "#FFFFFF", "#8A2A2B", 4.5],
    // night v2: date title and closing line, names on the lightest sky, card text
    ["night pale gold on bg", "#F3DDAA", "#0C1030", 4.5],
    ["night ink on low sky", "#F6EDDA", "#2C2C66", 4.5],
    ["night gold on low sky", "#E3BD70", "#2C2C66", 4.5],
    ["night muted on low sky", "#BDBAD4", "#2C2C66", 4.5],
    ["night muted on card", "#BDBAD4", "#232C66", 4.5],
    ["night seal initials", "#FFF1CB", "#1D2458", 4.5],
    // minimal v2: desk (bg) is darker than the sheet; labels, stamp initials
    ["minimal muted on desk", "#5C554B", "#E9E2D5", 4.5],
    ["minimal cinnabar on desk", "#8C3524", "#E9E2D5", 4.5],
    ["minimal stamp initials", "#F8F4EC", "#8C3524", 4.5],
    // atlas: ivory card, emerald countdown panel, pomegranate footer, seal
    ["atlas gold ink on the card", "#7A5A1E", "#FFFAF0", 4.5],
    ["atlas gold ink on bg", "#7A5A1E", "#F8F1E4", 4.5],
    ["atlas emerald on the card", "#0F6B4F", "#FFFAF0", 4.5],
    ["atlas names on the card", "#4E0E1E", "#FFFAF0", 4.5],
    ["atlas ivory on emerald", "#FFF4DF", "#0C4334", 4.5],
    ["atlas sand labels on emerald", "#E9D6A6", "#0C4334", 4.5],
    ["atlas sand on footer", "#E9D6A6", "#4A0C1A", 4.5],
    ["atlas saffron link on footer", "#F6C85A", "#4A0C1A", 4.5],
    ["atlas seal initials", "#3A0812", "#E8A21E", 4.5],
    // frost: kicker and names on the sky behind them, seal initials, window hint
    ["frost ice ink on the sky", "#24557F", "#C6DAEC", 4.5],
    ["frost names on the sky", "#122A45", "#C6DAEC", 4.5],
    ["frost seal initials", "#FFFFFF", "#2E5882", 4.5],
    ["frost hint on the pane", "#12304F", "#96B8D6", 4.5],
    // snowglobe: amber wish and pale kicker on the night, sender on the brass plate, hint
    ["snowglobe amber on the night", "#FFC871", "#3B2A46", 4.5],
    ["snowglobe kicker on the night", "#F4DDB0", "#17244F", 4.5],
    ["snowglobe name on brass", "#2B1A08", "#BF9346", 4.5],
    ["snowglobe joiner on brass", "#5A3A10", "#DDBA72", 4.5],
    // nikoh: champagne ink on the lace white and the seal
    ["nikoh champagne ink on lace", "#775C2B", "#FFFDF7", 4.5],
    ["nikoh seal initials", "#775C2B", "#FFFDF8", 4.5],
    ["nikoh champagne ink on seal edge", "#775C2B", "#E9DCBE", 4.5],
    // cloudlet: pink and blue inks on the white cards and washes, "?" seal
    ["cloudlet pink ink on white", "#A63A62", "#FFFFFF", 4.5],
    ["cloudlet blue ink on white", "#336395", "#FFFFFF", 4.5],
    ["cloudlet pink ink on pink wash", "#A63A62", "#FBE3EA", 4.5],
    ["cloudlet blue ink on blue wash", "#336395", "#E0EEFC", 4.5],
    ["cloudlet ink on pink cloud", "#38335E", "#F0A3BC", 4.5],
    ["cloudlet ink on blue cloud", "#38335E", "#98C0EA", 4.5],
    // balloons: the two ends of the pink-to-blue gradient, the footer and the intro hint
    ["balloons pink ink on bg", "#A82664", "#FBF6F8", 4.5],
    ["balloons blue ink on bg", "#1F579E", "#FBF6F8", 4.5],
    ["balloons footer link", "#FFC7DB", "#231F4E", 4.5],
    // lullaby: countdown moons, the map button's three stops, the seal and the hint
    ["lullaby ink on blush moon", "#161B3A", "#D98CA5", 4.5],
    ["lullaby ink on sky moon", "#161B3A", "#7FAEDB", 4.5],
    ["lullaby ink on map button", "#161B3A", "#F6C3CF", 4.5],
    ["lullaby seal initials", "#161B3A", "#F3DFB0", 4.5],
    ["lullaby muted on window", "#BEC2DC", "#2A3470", 4.5],
    // archa: the greeting card is cream with its own dark inks; seal initials on the red bauble
    ["archa ink on the card", "#3A1A12", "#FBF1DC", 4.5],
    ["archa red on the card", "#8E1B22", "#FBF1DC", 4.5],
    ["archa seal initials", "#FFF3D0", "#B4232C", 4.5],
    // teddy: the label, buttons, footer link and intro hint
    ["teddy ink on felt", "#4A3024", "#FFF9F0", 4.5],
    ["teddy toffee on felt", "#87491F", "#FFF9F0", 4.5],
    ["teddy cream footer", "#FFF3E2", "#553523", 4.5],
    ["teddy footer link", "#FFD9A8", "#553523", 4.5],
    // fireworks: clock time on its plate, names on the lightest sky, card text, seal initials
    ["fireworks time on the plate", "#FFF1C9", "#09080D", 4.5],
    ["fireworks names on low sky", "#F7EEDC", "#1C1428", 4.5],
    ["fireworks gold on low sky", "#E8C36A", "#1C1428", 4.5],
    ["fireworks muted on card", "#BDB29C", "#17141E", 4.5],
    ["fireworks seal initials", "#FFF1C9", "#0B0910", 4.5],
    // cake: cream on the raspberry date pill and doily, ink on the cream cards, links on the soft footer
    ["cake cream on raspberry", "#FFF8F0", "#A81E50", 4.5],
    ["cake raspberry on cream card", "#A81E50", "#FFFCF7", 4.5],
    ["cake raspberry on soft", "#A81E50", "#FFE6DA", 4.5],
    // neon: card text and labels on the two card tints, amber and cyan lettering, the intro initials
    ["neon muted on card", "#C8B5DD", "#281346", 4.5],
    ["neon cyan on card", "#9EF3FF", "#281346", 4.5],
    ["neon amber on marquee", "#FFE7B0", "#1B0C30", 4.5],
    ["neon muted on marquee", "#C8B5DD", "#1B0C30", 4.5],
    ["neon seal initials", "#FFF3FA", "#140822", 4.5],
    // carnival: cream on the teal ribbon and the red date badge, the yellow ticket, links on the soft footer
    ["carnival cream on teal", "#FFF6E0", "#0B5652", 4.5],
    ["carnival cream on red", "#FFF6E0", "#B3251E", 4.5],
    ["carnival ink on the yellow ticket", "#17313B", "#F7BE35", 4.5],
    ["carnival ink on the ticket seal", "#17313B", "#F2B21B", 4.5],
    // bowtie: inks on both halves of the split tone, gold foil stops, footer, date tag
    ["bowtie ink on blue half", "#1E2748", "#DDE9F6", 4.5],
    ["bowtie rose on blue half", "#9E3359", "#DDE9F6", 4.5],
    ["bowtie muted on blue half", "#565E7C", "#DDE9F6", 4.5],
    ["bowtie muted on blush half", "#565E7C", "#FBE7EB", 4.5],
    ["bowtie gold foil on blush", "#7A581A", "#FBE7EB", 4.5],
    ["bowtie gold foil on blue", "#7A581A", "#DDE9F6", 4.5],
    ["bowtie cream on navy", "#FFF4E8", "#1E2748", 4.5],
    ["bowtie pink link on navy", "#F5BCCB", "#1E2748", 4.5],
    ["bowtie seal mark", "#1E2748", "#E8CD86", 4.5],
    // botanical v2: gold ink (deco-3) for kickers and labels, wax-seal initials
    ["botanical gold ink on bg", "#7F6036", "#F7F2EA", 4.5],
    ["botanical gold ink on surface", "#7F6036", "#FFFDF8", 4.5],
    ["botanical gold ink on soft", "#7F6036", "#F1E7DC", 4.5],
    ["botanical seal initials", "#FFFDF8", "#5F7B5A", 4.5],
  ];
  for (const [label, text, background, minimum] of pairs) {
    assert.ok(contrast(text, background) >= minimum, `${label}: ${contrast(text, background).toFixed(2)}`);
  }
  // Footer links on their footer backgrounds.
  const footers: [string, string, string][] = [
    ["botanical", invitationTemplates[0].tokens.accent, invitationTemplates[0].tokens.soft],
    ["night", invitationTemplates[3].tokens.accent, invitationTemplates[3].tokens.bg],
    ["summit", invitationTemplates[6].tokens.accent, invitationTemplates[6].tokens.soft],
  ];
  for (const [label, text, background] of footers) assert.ok(contrast(text, background) >= 4.5, `${label} footer link`);
});

test("existing ids keep resolving and unknown ids fall back to botanical", () => {
  // The three ids already stored in drafts and paid invitations.
  for (const id of "botanical editorial minimal".split(" ")) {
    assert.ok(isInvitationTemplateId(id));
    assert.equal(getInvitationTemplate(id).id, id);
  }
  assert.equal(isInvitationTemplateId("sage"), false);
  assert.equal(getInvitationTemplate("unknown").id, "botanical");
  assert.equal(getInvitationTemplate(undefined).id, "botanical");
});

test("templateStyle exposes the token contract as CSS custom properties", () => {
  const style = templateStyle(getInvitationTemplate("heritage"));
  assert.equal(style["--t-hero-bg"], "#F6EEDD");
  assert.equal(style["--t-deco-4"], "#1D4C96");
  assert.match(style["--t-font-heading"]!, /--font-prata/);
  assert.match(style["--t-font-mono"]!, /--font-plex-mono/);
  assert.equal(style["--t-env-seal-ink"], "#17233F");
});

test("each offered event type has at least 5 designs and 3 distinct recommended designs of its own, and only its own in the catalogue", () => {
  for (const type of offeredEventTypes) {
    const ids = recommendedOrder[type];
    assert.equal(new Set(ids).size, 3, type);
    for (const id of ids) assert.equal(getInvitationTemplate(id).occasion, type, `${type}: ${id}`);
    assert.deepEqual(catalogueOrder(type).slice(0, 3).map((template) => template.id), ids);
    assert.ok(catalogueOrder(type).every((template) => template.occasion === type), type);
    assert.ok(catalogueOrder(type).length >= 5, `${type}: at least 5 designs (PO 2026-12-26)`);
  }
});
