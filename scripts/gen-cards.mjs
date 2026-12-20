// Generates teal SVG cards from live GitHub data. Run: GITHUB_TOKEN=... USERNAME=... node scripts/gen-cards.mjs
import { writeFileSync, mkdirSync } from "node:fs";
const USER = process.env.USERNAME || "creatorofc-gif";
const NAME = "Naitik Gupta";
const TAGLINE = "Building with TypeScript on GitHub.";
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const FONT = "Segoe UI,Helvetica,Arial,sans-serif", MONO = "Consolas,Menlo,monospace";

async function load() {
  if (process.env.MOCK) return JSON.parse(process.env.MOCK_JSON);
  const q = `query($u:String!){user(login:$u){followers{totalCount}
    repositories(ownerAffiliations:OWNER,privacy:PUBLIC,first:100){totalCount nodes{stargazerCount}}
    top:repositories(first:4,ownerAffiliations:OWNER,privacy:PUBLIC,isFork:false,orderBy:{field:PUSHED_AT,direction:DESC}){nodes{name description stargazerCount pushedAt primaryLanguage{name color}
      languages(first:6,orderBy:{field:SIZE,direction:DESC}){totalSize edges{size node{name color}}}}}
    contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{contributionCount}}}}
    allLangs:repositories(first:100,ownerAffiliations:OWNER,privacy:PUBLIC){nodes{primaryLanguage{name}}}}}`;
  const r = await fetch("https://api.github.com/graphql", { method: "POST",
    headers: { Authorization: `bearer ${process.env.GITHUB_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query: q, variables: { u: USER } }) });
  const j = await r.json(); if (!j.data) throw new Error(JSON.stringify(j));
  return j.data.user;
}
const ago = d => { const m = Math.max(1, Math.round((Date.now() - new Date(d)) / 6e4));
  const t = [[525600, "year"], [43200, "mo"], [10080, "week"], [1440, "day"], [60, "hour"], [1, "min"]];
  for (const [n, u] of t) if (m >= n) { const v = Math.floor(m / n); return `${v}${u === "mo" ? "mo" : " " + u + (v > 1 ? "s" : "")} ago`; } };
const defs = id => `<defs><linearGradient id="bg${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0b3a33"/><stop offset=".55" stop-color="#071f1c"/><stop offset="1" stop-color="#0a2a3a"/></linearGradient>
<radialGradient id="gl${id}" cx=".15" cy="0" r=".8"><stop offset="0" stop-color="#2dd4bf" stop-opacity=".35"/><stop offset="1" stop-color="#2dd4bf" stop-opacity="0"/></radialGradient></defs>`;
const frame = (w, h, id, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${defs(id)}
<rect width="${w}" height="${h}" rx="22" fill="url(#bg${id})"/><rect width="${w}" height="${h}" rx="22" fill="url(#gl${id})"/>
<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="21" fill="none" stroke="#2dd4bf" stroke-opacity=".35"/>${body}</svg>`;
const pill = (x, y, w, t) => `<rect x="${x}" y="${y}" width="${w}" height="30" rx="15" fill="#0f3d36" stroke="#2dd4bf" stroke-opacity=".5"/><text x="${x + w / 2}" y="${y + 20}" text-anchor="middle" font-family="${FONT}" font-size="13" font-weight="600" fill="#ccfbf1">${esc(t)}</text>`;

function donut(cx, cy, r, edges, total) {
  const C = 2 * Math.PI * r; let off = 0, out = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#0f3d36" stroke-width="9"/>`;
  for (const e of edges) { const len = C * e.size / total;
    out += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${e.node.color || "#5eead4"}" stroke-width="9" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-off}" transform="rotate(-90 ${cx} ${cy})"/>`; off += len; }
  const top = edges[0]; const pct = top ? Math.round(100 * top.size / total) : 0;
  return out + `<text x="${cx}" y="${cy + 4}" text-anchor="middle" font-family="${MONO}" font-size="12" font-weight="700" fill="#ccfbf1">${pct}%</text>`;
}

const u = await load();
const stars = u.repositories.nodes.reduce((a, r) => a + r.stargazerCount, 0);
const days = u.contributionsCollection.contributionCalendar.weeks.flatMap(w => w.contributionDays.map(d => d.contributionCount));
const total = u.contributionsCollection.contributionCalendar.totalContributions;
const active = days.filter(d => d > 0).length, busiest = Math.max(0, ...days);
mkdirSync("assets", { recursive: true });

// header
writeFileSync("assets/header.svg", frame(900, 260, "h", `<rect x="24" y="24" width="852" height="212" rx="16" fill="#031412" fill-opacity=".55" stroke="#2dd4bf" stroke-opacity=".3"/>
<circle cx="110" cy="105" r="52" fill="#0f3d36" stroke="#5eead4" stroke-width="3"/><rect x="82" y="86" width="56" height="20" rx="3" fill="#e879f9"/><rect x="82" y="108" width="56" height="26" rx="3" fill="#d946ef"/>
<text x="190" y="72" font-family="${MONO}" font-size="15" fill="#5eead4">@${esc(USER)}</text>
<text x="190" y="122" font-family="${FONT}" font-size="50" font-weight="700" fill="#ccfbf1">${esc(NAME)}</text>
<text x="190" y="150" font-family="${FONT}" font-size="16" fill="#5eead4">${esc(TAGLINE)}</text>
${pill(190, 178, 100, "TypeScript")}${pill(300, 178, 100, "JavaScript")}${pill(410, 178, 70, "CSS")}${pill(490, 178, 70, "HTML")}
<text x="780" y="120" text-anchor="middle" font-family="${FONT}" font-size="64" font-weight="700" fill="#5eead4">${stars}</text>
<text x="780" y="148" text-anchor="middle" font-family="${MONO}" font-size="12" letter-spacing="3" fill="#5eead4">TOTAL STARS</text>`));

// city summary
writeFileSync("assets/city-stats.svg", frame(900, 110, "c", `<text x="40" y="38" font-family="${MONO}" font-size="11" letter-spacing="3" fill="#5eead4">CONTRIBUTION CITY</text>
<text x="40" y="82" font-family="${FONT}" font-size="40" font-weight="700" fill="#ccfbf1">${total}</text>
<text x="${40 + String(total).length * 24 + 12}" y="80" font-family="${FONT}" font-size="14" fill="#5eead4">contributions in the last year</text>
<text x="520" y="52" font-family="${FONT}" font-size="14" fill="#ccfbf1">${active} active days</text><text x="520" y="76" font-family="${FONT}" font-size="14" fill="#ccfbf1">Busiest day: ${busiest}</text>
<text x="860" y="95" text-anchor="end" font-family="${FONT}" font-size="12" fill="#5eead4" fill-opacity=".8">Every building is a day; taller means more contributions.</text>`));

// population
const tiles = [["Stars", stars, "#5eead4", 50], ["Contributions", total, "#a78bfa", 1000], ["Repos", u.repositories.totalCount, "#60a5fa", 50], ["Followers", u.followers.totalCount, "#22d3ee", 100]];
let t = `<text x="40" y="52" font-family="${FONT}" font-size="26" font-weight="700" fill="#ccfbf1">Profile Signal</text><text x="40" y="74" font-family="${FONT}" font-size="12" fill="#5eead4">Live GitHub stats</text>`;
tiles.forEach(([l, v, c, max], i) => { const x = 40 + i * 205;
  t += `<rect x="${x}" y="96" width="190" height="110" rx="14" fill="#031412" fill-opacity=".7" stroke="#2dd4bf" stroke-opacity=".4"/>
<text x="${x + 18}" y="124" font-family="${MONO}" font-size="12" font-weight="700" fill="#ccfbf1">${l}</text>
<text x="${x + 18}" y="170" font-family="${FONT}" font-size="40" font-weight="700" fill="${c}">${v}</text>
<rect x="${x + 18}" y="184" width="154" height="7" rx="3.5" fill="#0f3d36"/><rect x="${x + 18}" y="184" width="${Math.max(6, Math.min(1, v / max) * 154)}" height="7" rx="3.5" fill="${c}"/>`; });
writeFileSync("assets/population.svg", frame(900, 230, "p", t));

// landmarks
let L = `<text x="30" y="36" font-family="${MONO}" font-size="12" letter-spacing="2" fill="#5eead4">PROJECTS.LIST &#160; ./projects.sh --all</text><text x="870" y="36" text-anchor="end" font-family="${MONO}" font-size="12" fill="#5eead4">${u.top.nodes.length} projects</text>`;
u.top.nodes.forEach((r, i) => { const x = 30 + (i % 2) * 425, y = 56 + Math.floor(i / 2) * 170, lg = r.languages;
  L += `<rect x="${x}" y="${y}" width="415" height="156" rx="12" fill="#031412" fill-opacity=".7" stroke="#2dd4bf" stroke-opacity=".4"/>
<text x="${x + 16}" y="${y + 24}" font-family="${MONO}" font-size="11" fill="#5eead4">&gt; ${esc(r.name.slice(0, 40))}</text>
<text x="${x + 16}" y="${y + 56}" font-family="${MONO}" font-size="17" font-weight="700" fill="#ccfbf1">${esc(r.name.length > 26 ? r.name.slice(0, 25) + "…" : r.name)} _</text>
<text x="${x + 16}" y="${y + 78}" font-family="${MONO}" font-size="12" fill="#5eead4">${esc((r.description || "No description provided.").slice(0, 38))}</text>
${r.primaryLanguage ? pill(x + 16, y + 92, Math.max(70, r.primaryLanguage.name.length * 9 + 24), r.primaryLanguage.name) : ""}
<text x="${x + 16}" y="${y + 142}" font-family="${MONO}" font-size="12" fill="#ccfbf1">★ ${r.stargazerCount} &#160; updated ${ago(r.pushedAt)}</text>
${lg.edges.length ? donut(x + 360, y + 80, 28, lg.edges, lg.totalSize) : ""}`; });
writeFileSync("assets/landmarks.svg", frame(900, 56 + Math.ceil(u.top.nodes.length / 2) * 170, "l", L));

// footer
writeFileSync("assets/footer.svg", frame(900, 90, "f", `<rect x="330" y="22" width="240" height="46" rx="23" fill="#0a1f1c" stroke="#5eead4" stroke-opacity=".6"/>
<text x="450" y="42" text-anchor="middle" font-family="${FONT}" font-size="11" fill="#99f6e4">GitHub</text><text x="450" y="58" text-anchor="middle" font-family="${FONT}" font-size="15" font-weight="700" fill="#ccfbf1">@${esc(USER)}</text>`));
console.log("cards written");
