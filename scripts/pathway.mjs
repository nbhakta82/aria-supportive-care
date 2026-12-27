#!/usr/bin/env node
// Draws content/<TOPIC>/pathway.svg from pathway.json, in the style of ARIA's four supportive care pathways
// (CINV, fever and neutropenia, pain, tumor lysis syndrome), and checks its geometry. No packages needed.
//
//   npm run pathway            draw every topic's pathway again
//
// Never edit a pathway.svg: change pathway.json. The browser test measures that every line of text fits its box.
import fs from "node:fs";
import { pathToFileURL } from "node:url";

let data;

// ---------------------------------------------------------------- style (from the production SVGs)
const C = {
  purple: "#7B2796", // titles, arrows, diamonds
  pillStroke: "#712D91",
  lilac: "#E3D5E9", // strip on the top edge of a clickable card
  border: "#D9D9D9",
  noteFill: "#FBFBFB",
  bodyText: "#53494A",
  noteText: "#575757",
  red: "#DC3545",
  focus: "#1874DC",
};
const FONT = "'St Jude Sans', 'St. Jude Sans', 'Open Sans', Arial, sans-serif";
const T = {
  title: { size: 18, lh: 23, weight: "bold", fill: C.purple },
  tool: { size: 18, lh: 23, weight: "bold", fill: C.focus },
  body: { size: 11, lh: 14, weight: "500", fill: C.bodyText },
  note: { size: 11, lh: 14, weight: "600", fill: C.noteText },
  decision: { size: 12, lh: 16, weight: "bold", fill: C.noteText },
  adaptHead: { size: 12, lh: 16, weight: "bold", fill: C.purple },
  adaptText: { size: 11, lh: 14, weight: "600", fill: C.noteText },
  small: { size: 10, lh: 13, weight: "500", fill: C.noteText },
  pill: { size: 9, weight: "500", fill: C.noteText },
};
const GAP_BLANK = 6; // extra space for an empty line

const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const r1 = (n) => Math.round(n * 10) / 10;

// ---------------------------------------------------------------- text layout
// Returns [{text, dy}] with dy = offset of the baseline from the first baseline.
function flow(lines, style) {
  const out = [];
  let dy = 0;
  let pending = 0;
  for (const raw of lines) {
    if (raw === "") {
      pending += GAP_BLANK;
      continue;
    }
    if (out.length) dy += style.lh + pending;
    pending = 0;
    out.push({ text: raw, dy });
  }
  return out;
}
const blockHeight = (placed, style) => (placed.length ? placed.at(-1).dy : 0) + style.size * 0.72;

// One <text> element. fit = region the measured text must stay in.
function textEl(placed, style, { x, y, anchor = "start", fit, xr }) {
  const spans = placed
    .map((p) => `<tspan x="${r1(x)}" y="${r1(y + p.dy)}">${esc(p.text)}</tspan>`)
    // A space of no size between lines, so that screen readers and search do not run two words together
    .join(`<tspan font-size="0"> </tspan>`);
  const anchorAttr = anchor === "start" ? "" : ` text-anchor="${anchor}"`;
  const fitAttr = fit ? ` data-fit="${fit}"` : xr ? ` data-fit="x ${r1(xr[0])} ${r1(xr[1])}"` : "";
  return `<text font-family="${FONT}" font-size="${style.size}" font-weight="${style.weight}" fill="${style.fill}"${anchorAttr}${fitAttr} xml:space="preserve">${spans}<tspan font-size="0"> </tspan></text>`;
}

// ---------------------------------------------------------------- shapes
let uid = 0;
function card(n, stripColor = C.lilac) {
  // white card, soft shadow, 6-unit coloured strip masked into the rounded top edge
  const id = `clip${++uid}`;
  return (
    `<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="6" fill="white" filter="url(#cardShadow)"/>` +
    `<clipPath id="${id}"><rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="6"/></clipPath>` +
    `<rect x="${n.x}" y="${n.y}" width="${n.w}" height="6" fill="${stripColor}" clip-path="url(#${id})"/>`
  );
}
function bodyPanel(n) {
  // open-topped panel that hangs under a card, as in the production figures
  const top = n.y + n.h - 6.5;
  const bottom = n.y + n.h + n.bodyH - 0.5;
  const l = n.x + 0.5;
  const r = n.x + n.w - 0.5;
  return `<path d="M${r} ${top}V${bottom - 6.5}a6.5 6.5 0 0 1-6.5 6.5H${l + 6.5}a6.5 6.5 0 0 1-6.5-6.5V${top}Z" fill="white" stroke="${C.border}"/>`;
}
function alertMark(cx, cy) {
  // red disc with a white exclamation mark: resource not available
  return (
    `<circle cx="${cx}" cy="${cy}" r="7.5" fill="${C.red}"/>` +
    `<rect x="${cx - 1}" y="${cy - 4.4}" width="2" height="5.4" rx="1" fill="white"/>` +
    `<circle cx="${cx}" cy="${cy + 3.4}" r="1.1" fill="white"/>`
  );
}

// ---------------------------------------------------------------- nodes
const fullHeight = (n) => n.h + (n.kind === "section" && n.body ? n.bodyH : 0);
const plain = (lines) => lines.filter(Boolean).join(" ").replace(/\s+/g, " ");

function drawNode(n) {
  let g = "";
  let panel = ""; // text under a card: as on ARIA, not part of the button
  const cx = n.x + n.w / 2;
  if (n.kind === "title" || n.kind === "section") {
    g += card(n);
    const placed = flow(n.lines, T.title);
    const y = n.y + 3 + (n.h - blockHeight(placed, T.title)) / 2 + T.title.size * 0.72;
    g += textEl(placed, T.title, { x: cx, y, anchor: "middle", xr: [n.x + 10, n.x + n.w - 10] });
    if (n.body) {
      panel = bodyPanel(n) + textEl(flow(n.body, T.body), T.body, { x: n.x + 16, y: n.y + n.h + 18, xr: [n.x + 12, n.x + n.w - 10] });
    }
  } else if (n.kind === "decision") {
    const r = n.w / 2;
    const cy = n.y + r;
    const side = r1(r * Math.SQRT2);
    g += `<rect x="${r1(cx - side / 2)}" y="${r1(cy - side / 2)}" width="${side}" height="${side}" rx="5" transform="rotate(45 ${cx} ${cy})" fill="white" stroke="${C.purple}" stroke-width="2"/>`;
    const placed = flow(n.lines, T.decision);
    const y = cy - blockHeight(placed, T.decision) / 2 + T.decision.size * 0.72;
    g += textEl(placed, T.decision, { x: cx, y, anchor: "middle", fit: `diamond ${cx} ${cy} ${r}` });
  } else if (n.kind === "tool") {
    // as ARIA's "Fluid Calculations Care Tool": white card, blue edge, heavier at the top
    g += `<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="6" fill="white" filter="url(#cardShadow)"/>`;
    g += `<rect x="${n.x + 0.75}" y="${n.y + 0.75}" width="${n.w - 1.5}" height="${n.h - 1.5}" rx="6" fill="none" stroke="${C.focus}" stroke-opacity="0.4" stroke-width="1.5"/>`;
    g += `<path d="M${n.x + 6} ${n.y + 3}H${n.x + n.w - 6}" stroke="${C.focus}" stroke-opacity="0.4" stroke-width="6" stroke-linecap="round"/>`;
    const placed = flow(n.lines, T.tool);
    const y = n.y + 3 + (n.h - blockHeight(placed, T.tool)) / 2 + T.tool.size * 0.72;
    g += textEl(placed, T.tool, { x: cx, y, anchor: "middle", xr: [n.x + 10, n.x + n.w - 10] });
  } else if (n.kind === "note") {
    g += `<rect x="${n.x + 0.5}" y="${n.y + 0.5}" width="${n.w - 1}" height="${n.h - 1}" rx="6.5" fill="${C.noteFill}" stroke="${C.border}"/>`;
    const placed = flow(n.lines, T.note);
    const y = n.y + (n.h - blockHeight(placed, T.note)) / 2 + T.note.size * 0.72;
    const centred = n.align === "center";
    g += textEl(placed, T.note, {
      x: centred ? cx : n.x + 13,
      y,
      anchor: centred ? "middle" : "start",
      xr: [n.x + 8, n.x + n.w - 8],
    });
  } else if (n.kind === "adaptation") {
    g += `<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="7" fill="white"/>`;
    g += `<rect x="${n.x + 0.5}" y="${n.y + 0.5}" width="${n.w - 1}" height="${n.h - 1}" rx="6.5" fill="none" stroke="${C.red}" stroke-opacity="0.4"/>`;
    g += alertMark(n.x + 21, n.y + 18);
    const head = flow(n.heading, T.adaptHead);
    g += textEl(head, T.adaptHead, { x: n.x + 36, y: n.y + 22, xr: [n.x + 30, n.x + n.w - 8] });
    const y = n.y + 22 + head.at(-1).dy + 22;
    g += textEl(flow(n.lines, T.adaptText), T.adaptText, { x: n.x + 14, y, xr: [n.x + 10, n.x + n.w - 8] });
  } else if (n.kind === "text") {
    g += textEl(flow(n.lines, T.small), T.small, { x: n.x, y: n.y + 10, xr: [n.x - 4, n.x + n.w + 4] });
  } else {
    throw new Error(`Unknown kind "${n.kind}" in ${n.id}`);
  }

  if (n.kind === "tool") {
    return `<a id="${esc(n.id)}" href="${esc(n.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(`${plain(n.lines)}: opens ARIA's calculator in a new window`)}">${g}</a>`;
  }
  if (!n.opens) return `<g id="${esc(n.id)}">${g}</g>`;
  const label = n.id.split("_").slice(2).join("_");
  const sec = data.meta.sections[n.opens];
  const where = sec ? `${sec.tabName}: ${sec.sidebar}` : n.opens;
  const ring = `<rect class="ring" x="${n.x - 4}" y="${n.y - 4}" width="${n.w + 8}" height="${n.h + 8}" rx="10" fill="none" stroke="${C.focus}" stroke-width="3" opacity="0"/>`;
  // The CPR's words this box rests on, so that the page can point at them in the section it opens
  const at = quotes(n.source);
  const button =
    `<g id="${esc(n.id)}" class="aria-node" role="button" tabindex="0" data-opens="${esc(n.opens)}" data-aria-target="${esc(`${n.opens}_${label}`)}" ` +
    `${at ? `data-at="${esc(at)}" ` : ""}aria-label="${esc(`${plain(n.lines)}. Opens ${where}.`)}">${g}${ring}</g>`;
  // The text under a card opens the same section for a mouse or a finger; keyboard and screen readers use the card
  return panel ? `${button}<g data-panel="${esc(n.id)}" data-panel-opens="${esc(n.opens)}">${panel}</g>` : button;
}
export const quotes = (source) => [...String(source || "").matchAll(/"([^"]{12,})"/g)].map((m) => m[1]).join("|");

// ---------------------------------------------------------------- connectors
function roundedPath(pts, radius = 10) {
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x, y] = pts[i];
    if (i === pts.length - 1) {
      d += `L${x} ${y}`;
      break;
    }
    const [px, py] = pts[i - 1];
    const [nx, ny] = pts[i + 1];
    const inLen = Math.hypot(x - px, y - py);
    const outLen = Math.hypot(nx - x, ny - y);
    const r = Math.min(radius, inLen / 2, outLen / 2);
    const ax = x - ((x - px) / inLen) * r;
    const ay = y - ((y - py) / inLen) * r;
    const bx = x + ((nx - x) / outLen) * r;
    const by = y + ((ny - y) / outLen) * r;
    d += `L${r1(ax)} ${r1(ay)}Q${x} ${y} ${r1(bx)} ${r1(by)}`;
  }
  return d;
}
function drawEdge(e) {
  const pts = e.points;
  const style = e.style || "flow";
  if (style === "leader") {
    return `<path d="${roundedPath(pts, 6)}" fill="none" stroke="${C.border}" stroke-width="2" stroke-dasharray="2 4" stroke-linecap="round"/>`;
  }
  let out = `<path d="${roundedPath(pts)}" fill="none" stroke="${C.purple}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
  if (style === "flow") {
    const [tx, ty] = pts.at(-1);
    const [px, py] = pts.at(-2);
    const len = Math.hypot(tx - px, ty - py);
    const ux = (tx - px) / len;
    const uy = (ty - py) / len;
    const a = 9; // open chevron head, as on the production arrows
    const p1 = [tx - ux * a - uy * a, ty - uy * a + ux * a];
    const p2 = [tx - ux * a + uy * a, ty - uy * a - ux * a];
    out += `<path d="M${r1(p1[0])} ${r1(p1[1])}L${tx} ${ty}L${r1(p2[0])} ${r1(p2[1])}" fill="none" stroke="${C.purple}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  return out;
}
const pillBox = (e) => ({ x: e.labelAt[0] - 15.5, y: e.labelAt[1] - 8.5, w: 31, h: 17 }); // as on the production figures
function drawPill(e) {
  const b = pillBox(e);
  return (
    `<g><rect x="${b.x + 0.5}" y="${b.y + 0.5}" width="${b.w - 1}" height="${b.h - 1}" rx="6.5" fill="white" stroke="${C.pillStroke}"/>` +
    `<text x="${e.labelAt[0]}" y="${e.labelAt[1] + 3.2}" text-anchor="middle" font-family="${FONT}" font-size="${T.pill.size}" font-weight="${T.pill.weight}" fill="${T.pill.fill}">${esc(e.label)}</text></g>`
  );
}

// ---------------------------------------------------------------- geometry checks (no browser)
function checks() {
  const problems = [];
  const byId = new Map();
  for (const n of data.nodes) {
    if (byId.has(n.id)) problems.push(`duplicate id: ${n.id}`);
    byId.set(n.id, n);
    const parts = n.id.split("_");
    if (parts[0] !== "NODE" || parts.length !== 3) problems.push(`id must be NODE_<code>_<label> with two underscores: ${n.id}`);
    const clickable = ["title", "section"].includes(n.kind);
    if (clickable !== Boolean(n.opens)) problems.push(`${n.id}: kind "${n.kind}" and opens "${n.opens}" disagree`);
    if ((n.kind === "tool") !== Boolean(n.url)) problems.push(`${n.id}: a tool box, and only a tool box, needs an address`);
    if (n.opens && !data.meta.sections[n.opens]) problems.push(`${n.id}: unknown section code ${n.opens}`);
    if (n.opens && parts[1] !== n.opens) problems.push(`${n.id}: id code differs from opens ${n.opens}`);
    if (!n.source) problems.push(`${n.id}: no source`);
    if ([...n.lines, ...(n.heading || []), ...(n.body || [])].some((line) => line.includes("•"))) problems.push(`${n.id}: ARIA's figures have no bullets; use short lines`);
    if (n.kind === "decision" && n.w !== n.h) problems.push(`${n.id}: a decision needs w = h`);
    if (n.x < 0 || n.y < 0 || n.x + n.w > data.width || n.y + fullHeight(n) > data.height) problems.push(`${n.id}: outside the canvas`);
  }
  for (const code of Object.keys(data.meta.sections)) if (code.includes("_")) problems.push(`section code with underscore: ${code}`);

  // distance from a point to a node: negative inside
  const inside = (n, x, y, grow = 0) => {
    if (n.kind === "decision") {
      const r = n.w / 2;
      return Math.abs(x - (n.x + r)) + Math.abs(y - (n.y + r)) < r + grow;
    }
    return x > n.x - grow && x < n.x + n.w + grow && y > n.y - grow && y < n.y + fullHeight(n) + grow;
  };
  const edgeDistance = (n, x, y) => {
    if (n.kind === "decision") {
      const r = n.w / 2;
      return Math.abs(Math.abs(x - (n.x + r)) + Math.abs(y - (n.y + r)) - r);
    }
    const h = fullHeight(n);
    const dx = Math.max(n.x - x, 0, x - (n.x + n.w));
    const dy = Math.max(n.y - y, 0, y - (n.y + h));
    if (dx || dy) return Math.hypot(dx, dy);
    return Math.min(x - n.x, n.x + n.w - x, y - n.y, n.y + h - y);
  };
  const rectOf = (n) => ({ x: n.x, y: n.y, w: n.w, h: fullHeight(n) });
  const rectsTouch = (a, b, m) => a.x < b.x + b.w + m && b.x < a.x + a.w + m && a.y < b.y + b.h + m && b.y < a.y + a.h + m;
  const nodeTouch = (a, b, m) => {
    if (a.kind !== "decision" && b.kind !== "decision") return rectsTouch(rectOf(a), rectOf(b), m);
    const [d, o] = a.kind === "decision" ? [a, b] : [b, a];
    if (o.kind === "decision") {
      return Math.abs(d.x + d.w / 2 - (o.x + o.w / 2)) + Math.abs(d.y + d.h / 2 - (o.y + o.h / 2)) < d.w / 2 + o.w / 2 + m;
    }
    const r = rectOf(o);
    const cx = d.x + d.w / 2;
    const cy = d.y + d.h / 2;
    const px = Math.min(Math.max(cx, r.x), r.x + r.w);
    const py = Math.min(Math.max(cy, r.y), r.y + r.h);
    return Math.abs(px - cx) + Math.abs(py - cy) < d.w / 2 + m;
  };
  const MIN_GAP = 8;
  for (let i = 0; i < data.nodes.length; i++) {
    for (let j = i + 1; j < data.nodes.length; j++) {
      if (nodeTouch(data.nodes[i], data.nodes[j], MIN_GAP)) problems.push(`closer than ${MIN_GAP} units: ${data.nodes[i].id} / ${data.nodes[j].id}`);
    }
  }
  const pills = [];
  for (const e of data.edges) {
    const from = byId.get(e.from);
    const to = byId.get(e.to);
    const name = `${e.from} -> ${e.to}`;
    if (!from || !to) {
      problems.push(`edge with unknown node: ${name}`);
      continue;
    }
    const first = e.points[0];
    const last = e.points.at(-1);
    if (edgeDistance(from, ...first) > 4) problems.push(`edge does not start on its node: ${name}`);
    if (edgeDistance(to, ...last) > 6) problems.push(`edge does not end on its node: ${name}`);
    for (let i = 1; i < e.points.length; i++) {
      const [ax, ay] = e.points[i - 1];
      const [bx, by] = e.points[i];
      if (ax !== bx && ay !== by) problems.push(`slanted segment in ${name}`);
      const steps = Math.ceil(Math.hypot(bx - ax, by - ay) / 2);
      for (const n of data.nodes) {
        if (n === from || n === to) continue;
        for (let s = 0; s <= steps; s++) {
          if (inside(n, ax + ((bx - ax) * s) / steps, ay + ((by - ay) * s) / steps, 3)) {
            problems.push(`edge ${name} runs through ${n.id}`);
            break;
          }
        }
      }
    }
    if (e.label) {
      if (!e.labelAt) {
        problems.push(`label without labelAt: ${name}`);
        continue;
      }
      const b = pillBox(e);
      const onEdge = e.points.some((p, i) => {
        if (!i) return false;
        const q = e.points[i - 1];
        return (
          e.labelAt[0] >= Math.min(p[0], q[0]) - 1 && e.labelAt[0] <= Math.max(p[0], q[0]) + 1 &&
          e.labelAt[1] >= Math.min(p[1], q[1]) - 1 && e.labelAt[1] <= Math.max(p[1], q[1]) + 1
        );
      });
      if (!onEdge) problems.push(`label is not on its line: ${name}`);
      for (const n of data.nodes) {
        const corners = [[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]];
        if (corners.some(([x, y]) => inside(n, x, y, 2))) problems.push(`${e.label} label touches ${n.id}`);
      }
      // the arrowhead must stay clear of the pill
      const tipGap = Math.hypot(last[0] - e.labelAt[0], last[1] - e.labelAt[1]) - (last[1] === e.labelAt[1] ? b.w / 2 : b.h / 2);
      if (tipGap < 13) problems.push(`${e.label} label too close to the arrowhead (${Math.round(tipGap)}): ${name}`);
      pills.push(b);
    }
  }
  return problems;
}

// ---------------------------------------------------------------- build the SVG
function buildSvg() {
  const m = data.meta;
  // Hover and keyboard focus are styled by the app (supportive.css), so the drawing carries no styles of its own
  const defs =
    `<defs><filter id="cardShadow" x="-10%" y="-20%" width="120%" height="170%" color-interpolation-filters="sRGB">` +
    `<feFlood flood-opacity="0" result="BackgroundImageFix"/>` +
    `<feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha"/>` +
    `<feMorphology radius="5" operator="erode" in="SourceAlpha" result="spread"/>` +
    `<feOffset dy="5"/><feGaussianBlur stdDeviation="5.2"/>` +
    `<feComposite in2="hardAlpha" operator="out"/>` +
    `<feColorMatrix type="matrix" values="0 0 0 0 0.364876 0 0 0 0 0.364876 0 0 0 0 0.364876 0 0 0 0.2 0"/>` +
    `<feBlend mode="normal" in2="BackgroundImageFix" result="shadow"/>` +
    `<feBlend mode="normal" in="SourceGraphic" in2="shadow" result="shape"/></filter></defs>`;
  const order = { leader: 0, line: 1, flow: 2 };
  const edges = [...data.edges].sort((a, b) => order[a.style || "flow"] - order[b.style || "flow"]);
  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<svg width="${data.width}" height="${data.height}" viewBox="0 0 ${data.width} ${data.height}" fill="none" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="${esc(`${m.title}. ${m.description}`)}">\n` +
    `${defs}\n` +
    `<g id="${esc(m.rootId)}">\n` +
    `<g id="connectors" aria-hidden="true">\n${edges.map(drawEdge).join("\n")}\n</g>\n` +
    `<g id="nodes">\n${data.nodes.map(drawNode).join("\n")}\n</g>\n` +
    `<g id="branch-labels">\n${data.edges.filter((e) => e.label).map(drawPill).join("\n")}\n</g>\n` +
    `</g>\n</svg>\n`
  );
}

// The browser test (e2e/journey.mjs) measures every text line against its box, from the data-fit attributes.

// ---------------------------------------------------------------- the drawing, for the build, the checks and the tests
/** Section names for the boxes' spoken labels, from the topic recipe. */
const sectionNames = (topic) => Object.fromEntries(topic.tabs.flatMap((t) => t.sections.map((s) => [s.code, { tabName: t.label, sidebar: s.label }])));

export function drawPathway(input, topic) {
  data = { ...input, meta: { ...input.meta, sections: sectionNames(topic) } };
  uid = 0;
  return buildSvg();
}
export function checkGeometry(input, topic) {
  data = { ...input, meta: { ...input.meta, sections: sectionNames(topic) } };
  return checks();
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  let failed = 0;
  for (const key of fs.readdirSync("content").filter((k) => fs.existsSync(`content/${k}/pathway.json`))) {
    const input = JSON.parse(fs.readFileSync(`content/${key}/pathway.json`, "utf8"));
    const topic = JSON.parse(fs.readFileSync(`content/${key}/topic.json`, "utf8"));
    fs.writeFileSync(`content/${key}/pathway.svg`, drawPathway(input, topic));
    const problems = checkGeometry(input, topic);
    failed += problems.length;
    console.log(`${key}: pathway.svg drawn (${input.width} x ${input.height}; ${input.nodes.length} boxes, ${input.nodes.filter((n) => n.opens).length} clickable)`);
    for (const p of problems) console.log(`  - ${p}`);
  }
  process.exitCode = failed ? 1 : 0;
}
