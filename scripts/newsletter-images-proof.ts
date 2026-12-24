/**
 * newsletter-images-proof — the designed newsletters' pictures and fonts load from a running site.
 *
 * Run by .github/workflows/newsletter-images.yml against a production build (`next start`), Postgres and
 * a PRIVATE bucket (no anonymous read, no NEXT_PUBLIC_CDN_URL), so the only way a picture can load is
 * through the site's own route, /newsletter/media/<id>/<w>x<h>-<crop>.jpg.
 *
 *   npx tsx scripts/newsletter-images-proof.ts render <out>   seed records and issues, render all six
 *   npx tsx scripts/newsletter-images-proof.ts check  <out>   fetch every address; open each email in Chrome
 *
 * `render` writes `<out>/<Design>.html` and `.txt`. `check` needs the site on NEXT_PUBLIC_SITE_URL, the
 * out folder served on PROOF_PAGES_URL (a different origin, as a mail program is), and CHROME. It writes
 * `<out>/<Design>.png` and `<out>/report.json`, and exits non-zero on the first thing that does not hold.
 *
 * Each sent issue is rendered and recorded the way the drain does it (renderIssue with a `mediaIds` set,
 * then recordIssueMedia). After Chrome has opened every email, `check` takes a craft's cover away and
 * unpublishes it, and deletes the Announcement issue: the craft's old picture must still load from the
 * Dispatch email, and the deleted issue's own picture must not.
 *
 * The pictures are drawn here with sharp: flat colour and a label, nothing that could pass for a
 * photograph. Every record it makes has a `proof-` slug.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";

import { CreateBucketCommand, HeadBucketCommand, S3Client } from "@aws-sdk/client-s3";
import type { NewsletterTemplate, Prisma } from "@prisma/client";
import sharp from "sharp";

import { prisma } from "@/lib/db";
import { siteUrl, storageEnv } from "@/lib/env";
import { EMAIL_FONTS_PATH, EMAIL_FONT_FACES } from "@/lib/newsletter/email-fonts";
import { personaliseIssueEmail } from "@/lib/newsletter/email-layout";
import { recordIssueMedia } from "@/lib/newsletter/email-media-access";
import { renderIssue } from "@/lib/newsletter/issues";
import { putObject } from "@/lib/storage/client";

const [mode, outArg] = process.argv.slice(2);
const OUT = path.resolve(outArg ?? "newsletter-proof");
const DESIGNS: { name: string; template: NewsletterTemplate; pictures: boolean }[] = [
  { name: "Dispatch", template: "DISPATCH", pictures: true },
  { name: "FieldNotes", template: "FIELD_NOTES", pictures: true },
  { name: "Spotlight", template: "SPOTLIGHT", pictures: true },
  { name: "Invitation", template: "INVITATION", pictures: true },
  { name: "Research", template: "RESEARCH", pictures: false },
  { name: "Announcement", template: "ANNOUNCEMENT", pictures: true }
];
const DRAFT_NAME = "FieldNotesTestCopy";

function fail(message: string): never {
  console.error(`FAIL — ${message}`);
  process.exit(1);
}

const PALETTE = ["#6b2fa8", "#b5651d", "#2f6b4f", "#8c2f39", "#2f4b8c", "#a0772b", "#4b2f6b", "#2f7d8c", "#7d2f6b", "#5a6b2f", "#8c5a2f", "#2f3d8c", "#6b4b2f", "#3d8c2f"];

async function plate(index: number, width: number, height: number): Promise<Buffer> {
  const colour = PALETTE[index % PALETTE.length]!;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="${colour}"/><circle cx="${width * 0.72}" cy="${height * 0.38}" r="${Math.min(width, height) * 0.22}" fill="#ffffff" fill-opacity="0.18"/><text x="50%" y="56%" font-family="sans-serif" font-size="${Math.round(height / 9)}" fill="#ffffff" text-anchor="middle">Proof picture ${index + 1}</text></svg>`;
  return sharp(Buffer.from(svg)).jpeg({ quality: 85 }).toBuffer();
}

async function ensureBucket(): Promise<void> {
  const env = storageEnv();
  const client = new S3Client({
    region: env.region,
    endpoint: env.endpoint,
    forcePathStyle: env.forcePathStyle,
    credentials: { accessKeyId: env.accessKeyId, secretAccessKey: env.secretAccessKey }
  });
  try {
    await client.send(new HeadBucketCommand({ Bucket: env.bucket }));
  } catch {
    await client.send(new CreateBucketCommand({ Bucket: env.bucket }));
  }
}

async function picture(index: number, label: string, size: { width: number; height: number } = { width: 1600, height: 1100 }): Promise<string> {
  const objectKey = `media/2026/12/${(index + 1).toString(16).padStart(16, "0")}-proof-${index + 1}.jpg`;
  const body = await plate(index, size.width, size.height);
  await putObject({ key: objectKey, body, contentType: "image/jpeg" });
  const row = await prisma.mediaAsset.upsert({
    where: { objectKey },
    update: {},
    create: {
      kind: "IMAGE",
      objectKey,
      fileName: `proof-${index + 1}.jpg`,
      mimeType: "image/jpeg",
      byteSize: body.length,
      width: size.width,
      height: size.height,
      altText: label,
      caption: index === 0 ? "A proof plate" : null,
      credit: index === 0 ? "Drawn for the check" : null
    },
    select: { id: true }
  });
  return row.id;
}

function doc(text: string): Prisma.InputJsonValue {
  return { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] };
}

async function render(): Promise<void> {
  mkdirSync(OUT, { recursive: true });
  await ensureBucket();

  const pics: string[] = [];
  const labels = ["A frame of embroidery", "A lathe and lacquer", "A brass vessel", "Block printing", "A wall painting", "A stone carving", "Weaving", "Terracotta", "Wood carving", "Metal craft", "A portrait of a speaker", "A portrait of an artisan", "An author", "A banner"];
  for (const [index, label] of labels.entries()) {
    pics.push(await picture(index, label, index >= 10 && index <= 12 ? { width: 800, height: 800 } : undefined));
  }
  const draftOnly = await picture(14, "A picture only a draft uses");
  const glassCover = await picture(15, "Glass");
  const deletedOnly = await picture(16, "A picture only a deleted issue uses");

  const admin = await prisma.user.findFirst({ where: { email: process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase() }, select: { id: true } });
  if (!admin) fail("the seeded administrator is missing; run npm run seed first");
  await prisma.user.update({ where: { id: admin.id }, data: { avatarId: pics[12] } });

  const category = await prisma.category.upsert({ where: { slug: "proof-field-notes" }, update: {}, create: { slug: "proof-field-notes", name: "Field notes" } });
  const post = (slug: string, title: string, cover: string | null, extra: Partial<Prisma.PostUncheckedCreateInput> = {}) =>
    prisma.post.upsert({
      where: { slug },
      update: {},
      create: { slug, title, status: "PUBLISHED", publishedAt: new Date(), coverId: cover, categoryId: category.id, excerpt: `${title}, in one line.`, ...extra },
      select: { id: true }
    });
  const lead = await post("proof-lead", "The thread that tells the story", pics[0]!, { subtitle: "Scenes from village life, worked in running stitch." });
  const stories = [await post("proof-story-a", "The block and the hand", pics[3]!), await post("proof-story-b", "Painting the wall before the festival", pics[4]!), await post("proof-story-c", "Stone, hammer and patience", pics[5]!)];
  const notes = await post("proof-notes", "The block remembers the hand", pics[3]!, { authorId: admin.id, readingMinutes: 8, subtitle: "A day at a printing table." });
  const call = await post("proof-call", "Call for applications", null);

  const craft = (slug: string, name: string, cover: string) =>
    prisma.craft.upsert({ where: { slug }, update: {}, create: { slug, name, status: "PUBLISHED", coverId: cover, summary: `${name}, in one line.` }, select: { id: true } });
  const crafts = [await craft("proof-textile", "Textile", pics[6]!), await craft("proof-wood", "Wood", pics[8]!), await craft("proof-metal", "Metal", pics[9]!), await craft("proof-clay", "Clay", pics[7]!)];
  const glass = await craft("proof-glass", "Glass", glassCover);

  const person = (slug: string, name: string, photo: string) =>
    prisma.person.upsert({ where: { slug }, update: {}, create: { slug, name, kind: "FACULTY", status: "PUBLISHED", photoId: photo, designation: "Professor" }, select: { id: true } });
  const speakers = [await person("proof-speaker", "Asha Devi", pics[10]!), await person("proof-artisan", "Ravi Kumar", pics[11]!)];

  const startsAt = new Date(Date.now() + 20 * 86_400_000);
  const event = await prisma.coeEvent.upsert({
    where: { slug: "proof-seminar" },
    update: {},
    create: {
      slug: "proof-seminar",
      title: "Seminar: Craft and computation",
      summary: "Researchers, designers and artisans for an afternoon on craft and computation.",
      status: "PUBLISHED",
      startsAt,
      endsAt: new Date(startsAt.getTime() + 3 * 3_600_000),
      mode: "HYBRID",
      venue: "Main Building, IIT Kharagpur",
      isRegistrationOpen: true,
      coverId: pics[13]!,
      speakers: { create: speakers.map((speaker, position) => ({ personId: speaker.id, position })) },
      agenda: { create: [{ title: "Welcome", position: 0 }, { title: "Talk", position: 1 }, { title: "Live demonstration", position: 2 }] }
    },
    select: { id: true }
  });

  const paper = (slug: string, title: string) =>
    prisma.publication.upsert({ where: { slug }, update: {}, create: { slug, title, kind: "JOURNAL_ARTICLE", authorLine: "A. Author and B. Author", year: 2026, status: "PUBLISHED" }, select: { id: true } });
  const papers = [await paper("proof-paper-a", "Patterns in the archive"), await paper("proof-paper-b", "Reading a block print")];

  const data: Record<NewsletterTemplate, Prisma.InputJsonValue | null> = {
    CLASSIC: null,
    DISPATCH: {
      issueNumber: "12",
      dateline: "December 2026",
      pictureIds: [pics[0]!, pics[1]!, pics[2]!],
      leadId: lead.id,
      stats: [{ value: "48", label: "new records" }, { value: "12", label: "crafts documented" }, { value: "9", label: "artisans recorded" }],
      storyIds: stories.map((row) => row.id),
      eventIds: [event.id],
      craftIds: [crafts[0]!.id, crafts[1]!.id, crafts[2]!.id, glass.id]
    },
    FIELD_NOTES: { issueNumber: "4", dateline: "December 2026", storyId: notes.id, heroId: pics[3]!, quote: "The pattern lives in the blocks.", quoteBy: "A printer", pairIds: [pics[6]!, pics[7]!], moreIds: [stories[0]!.id, stories[1]!.id] },
    SPOTLIGHT: {
      issueNumber: "3",
      dateline: "December 2026",
      pictureIds: [pics[4]!, pics[5]!, pics[6]!],
      eyebrow: "This month's craft",
      dek: "The painting traditions the archive holds.",
      facts: [{ label: "Traditions", value: "Six" }, { label: "Materials", value: "Pigments" }],
      stats: [{ value: "48", label: "records" }],
      archiveIds: [pics[7]!, pics[8]!, pics[9]!],
      relatedIds: [crafts[0]!.id, crafts[3]!.id]
    },
    INVITATION: { eventId: event.id, eyebrow: "You are invited", language: "English and Bengali", note: "Seats in the room are limited." },
    RESEARCH: { period: "Winter", year: "2026", intro: "New papers from the Centre.", papers: papers.map((row) => ({ id: row.id, finding: "What it found, in plain words." })) },
    ANNOUNCEMENT: { eyebrow: "Applications open", opensOn: "2026-12-26", closesOn: "2027-01-20", resultsOn: "2027-02-10", pictureIds: [pics[1]!, deletedOnly], lead: "The Centre invites artisan collectives to apply.", checklist: ["Working in a craft tradition"], callId: call.id }
  };

  const written: string[] = [];
  const issueIds: Record<string, string> = {};
  const issueRow = async (name: string, template: NewsletterTemplate, status: "SENT" | "DRAFT", templateData: Prisma.InputJsonValue | null) => {
    const title = `Proof: ${name}`;
    const existing = await prisma.newsletterIssue.findFirst({ where: { title }, select: { id: true } });
    const fields = { title, subject: title, preheader: `The ${name} design, rendered for the check.`, body: doc("A paragraph of the issue's own words."), template, templateData: templateData ?? undefined, status, sentAt: status === "SENT" ? new Date() : null };
    return existing
      ? prisma.newsletterIssue.update({ where: { id: existing.id }, data: fields })
      : prisma.newsletterIssue.create({ data: fields });
  };

  for (const design of DESIGNS) {
    const issue = await issueRow(design.name, design.template, "SENT", data[design.template]);
    const mediaIds = new Set<string>();
    const rendered = personaliseIssueEmail(await renderIssue(issue, { mediaIds }), `${siteUrl()}/newsletter/unsubscribe?token=proof`);
    await recordIssueMedia(issue.id, mediaIds);
    issueIds[design.name] = issue.id;
    writeFileSync(path.join(OUT, `${design.name}.html`), rendered.html);
    writeFileSync(path.join(OUT, `${design.name}.txt`), rendered.text);
    written.push(design.name);
  }

  const draft = await issueRow(DRAFT_NAME, "FIELD_NOTES", "DRAFT", { storyId: notes.id, heroId: draftOnly });
  const testCopy = personaliseIssueEmail(await renderIssue(draft, { isTest: true }), `${siteUrl()}/newsletter`);
  writeFileSync(path.join(OUT, `${DRAFT_NAME}.html`), testCopy.html);
  writeFileSync(path.join(OUT, "fixtures.json"), JSON.stringify({ draftOnly, published: pics[0], glassId: glass.id, glassCover, deletedOnly, issueIds }, null, 2));
  console.log(`rendered ${written.join(", ")} and ${DRAFT_NAME} into ${OUT}`);
}

interface Fetched {
  url: string;
  status: number;
  type: string | null;
  cache: string | null;
  corp: string | null;
  acao?: string | null;
  bytes: number;
}

async function fetched(url: string, headers: Record<string, string> = {}): Promise<Fetched> {
  const response = await fetch(url, { headers });
  const body = new Uint8Array(await response.arrayBuffer());
  return {
    url,
    status: response.status,
    type: response.headers.get("content-type"),
    cache: response.headers.get("cache-control"),
    corp: response.headers.get("cross-origin-resource-policy"),
    acao: response.headers.get("access-control-allow-origin"),
    bytes: body.length
  };
}

function imageSources(html: string): string[] {
  return [...html.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g)].map((match) => match[1]!.replace(/&amp;/g, "&"));
}

function chrome(args: string[]): string {
  const binary = process.env.CHROME;
  if (!binary) fail("CHROME is not set");
  return execFileSync(binary, ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", ...args], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
}

async function check(): Promise<void> {
  const site = siteUrl();
  const pages = process.env.PROOF_PAGES_URL?.replace(/\/$/, "");
  if (!pages) fail("PROOF_PAGES_URL is not set");
  const report: Record<string, unknown> = {};
  const problems: string[] = [];
  const names = [...DESIGNS.map((design) => design.name), DRAFT_NAME];
  const drawsPictures = new Set([...DESIGNS.filter((design) => design.pictures).map((design) => design.name), DRAFT_NAME]);

  for (const name of names) {
    const html = readFileSync(path.join(OUT, `${name}.html`), "utf8");
    const sources = imageSources(html);
    const pictures = sources.filter((src) => src.includes("/newsletter/media/"));
    if (drawsPictures.has(name) && pictures.length === 0) problems.push(`${name}: no picture points at /newsletter/media`);
    if (!drawsPictures.has(name) && pictures.length > 0) problems.push(`${name}: a design with no picture slots drew ${pictures.length}`);
    for (const src of sources) {
      if (!src.startsWith(`${site}/`)) problems.push(`${name}: ${src} is not on the site's origin`);
    }
    const results = await Promise.all(pictures.map((src) => fetched(src)));
    for (const result of results) {
      if (result.status !== 200 || result.type !== "image/jpeg" || result.bytes === 0) problems.push(`${name}: ${result.url} answered ${result.status} ${result.type}`);
      if (!result.cache?.includes("max-age=")) problems.push(`${name}: ${result.url} has no cache lifetime`);
      if (result.corp !== "cross-origin") problems.push(`${name}: ${result.url} lacks Cross-Origin-Resource-Policy: cross-origin`);
    }

    const probe = `<!DOCTYPE html><html><body style="margin:0"><iframe id="mail" src="${name}.html" width="680" height="200" style="border:0"></iframe><pre id="out">PENDING</pre><script>
const frame = document.getElementById("mail");
frame.addEventListener("load", async () => {
  const d = frame.contentDocument;
  await Promise.all([...d.images].map((i) => i.complete ? null : new Promise((r) => { i.onload = r; i.onerror = r; })));
  await d.fonts.ready;
  const images = [...d.images].map((i) => ({ src: i.currentSrc, loaded: i.complete && i.naturalWidth > 0, naturalWidth: i.naturalWidth }));
  const fonts = [...d.fonts].map((f) => ({ family: f.family, style: f.style, status: f.status }));
  document.getElementById("out").textContent = "RESULT" + JSON.stringify({ images, fonts, height: d.documentElement.scrollHeight }) + "END";
});
</script></body></html>`;
    writeFileSync(path.join(OUT, `probe-${name}.html`), probe);
    const dom = chrome(["--virtual-time-budget=20000", "--dump-dom", `${pages}/probe-${name}.html`]);
    const match = /RESULT(.*?)END/s.exec(dom);
    if (!match) {
      problems.push(`${name}: Chrome did not finish loading the email`);
      continue;
    }
    const seen = JSON.parse(match[1]!.replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")) as {
      images: { src: string; loaded: boolean }[];
      fonts: { family: string; style: string; status: string }[];
      height: number;
    };
    for (const image of seen.images) if (!image.loaded) problems.push(`${name}: Chrome could not draw ${image.src}`);
    for (const font of seen.fonts) if (font.status === "error") problems.push(`${name}: Chrome could not load the ${font.family} ${font.style} face`);
    if (!seen.fonts.some((font) => font.status === "loaded")) problems.push(`${name}: no web font loaded`);
    chrome([`--window-size=680,${seen.height}`, "--virtual-time-budget=20000", `--screenshot=${path.join(OUT, `${name}.png`)}`, `${pages}/${name}.html`]);
    report[name] = { fetched: results, chrome: seen };
  }

  const fixtures = JSON.parse(readFileSync(path.join(OUT, "fixtures.json"), "utf8")) as {
    draftOnly: string;
    published: string;
    glassId: string;
    glassCover: string;
    deletedOnly: string;
    issueIds: Record<string, string>;
  };
  const draftHtml = readFileSync(path.join(OUT, `${DRAFT_NAME}.html`), "utf8");
  const signed = imageSources(draftHtml).find((src) => src.includes(`/newsletter/media/${fixtures.draftOnly}/`));
  if (!signed) problems.push("the test copy does not carry the draft's picture");
  const refusals: Record<string, Fetched> = {};
  if (signed) {
    const unsigned = signed.split("?")[0]!;
    refusals.draftUnsigned = await fetched(unsigned);
    refusals.draftForged = await fetched(`${unsigned}?preview=9999999999.forged`);
    if (refusals.draftUnsigned.status !== 404) problems.push(`a draft's picture without a preview signature answered ${refusals.draftUnsigned.status}`);
    if (refusals.draftForged.status !== 404) problems.push(`a draft's picture with a forged signature answered ${refusals.draftForged.status}`);
  }
  refusals.unknownSize = await fetched(`${site}/newsletter/media/${fixtures.published}/999x999-full.jpg`);
  refusals.unknownMedia = await fetched(`${site}/newsletter/media/nosuchmedia000000000000/536x400-full.jpg`);
  if (refusals.unknownSize.status !== 404) problems.push(`a size no design draws answered ${refusals.unknownSize.status}`);
  if (refusals.unknownMedia.status !== 404) problems.push(`an unknown picture answered ${refusals.unknownMedia.status}`);
  report.refusals = refusals;

  const dispatch = await prisma.newsletterIssue.findUnique({ where: { id: fixtures.issueIds.Dispatch! }, select: { emailMediaIds: true } });
  if (!dispatch?.emailMediaIds.includes(fixtures.glassCover)) problems.push("the Dispatch issue did not record the Glass craft's cover");
  const glassSrc = imageSources(readFileSync(path.join(OUT, "Dispatch.html"), "utf8")).find((src) => src.includes(`/newsletter/media/${fixtures.glassCover}/`));
  const deletedSrc = imageSources(readFileSync(path.join(OUT, "Announcement.html"), "utf8")).find((src) => src.includes(`/newsletter/media/${fixtures.deletedOnly}/`));
  if (!glassSrc) problems.push("the Dispatch email does not carry the Glass craft's cover");
  if (!deletedSrc) problems.push("the Announcement email does not carry its own picture");
  await prisma.craft.update({ where: { id: fixtures.glassId }, data: { coverId: fixtures.published, status: "DRAFT" } });
  await prisma.newsletterIssue.update({ where: { id: fixtures.issueIds.Announcement! }, data: { deletedAt: new Date() } });
  const afterSending: Record<string, Fetched> = {};
  if (glassSrc) {
    afterSending.coverSwappedAndUnpublished = await fetched(glassSrc);
    if (afterSending.coverSwappedAndUnpublished.status !== 200) {
      problems.push(`a sent email's picture answered ${afterSending.coverSwappedAndUnpublished.status} after its craft's cover was swapped and the craft unpublished`);
    }
  }
  if (deletedSrc) {
    afterSending.issueDeleted = await fetched(deletedSrc);
    if (afterSending.issueDeleted.status !== 404) problems.push(`a deleted issue's own picture answered ${afterSending.issueDeleted.status}`);
  }
  report.recorded = { Dispatch: dispatch?.emailMediaIds.length ?? 0 };
  report.afterSending = afterSending;

  const fonts: Fetched[] = [];
  for (const face of EMAIL_FONT_FACES) {
    const result = await fetched(`${site}${EMAIL_FONTS_PATH}/${face.file}`, { Origin: pages });
    fonts.push(result);
    if (result.status !== 200 || result.acao !== "*" || !result.type?.includes("font/woff2")) {
      problems.push(`${face.file} answered ${result.status} ${result.type} with Access-Control-Allow-Origin ${result.acao}`);
    }
  }
  report.fonts = fonts;

  writeFileSync(path.join(OUT, "report.json"), JSON.stringify(report, null, 2));
  const shots = readdirSync(OUT).filter((file) => file.endsWith(".png"));
  console.log(`checked ${names.length} emails; screenshots: ${shots.join(", ")}`);
  if (problems.length > 0) {
    console.error(`\nFAIL — ${problems.length} problem(s):`);
    for (const problem of problems) console.error(`  • ${problem}`);
    process.exit(1);
  }
  console.log("PASS — every picture loaded from the site's own route, the refusals refused, and the fonts load cross-origin.");
}

async function main(): Promise<void> {
  if (mode === "render") await render();
  else if (mode === "check") await check();
  else fail("usage: newsletter-images-proof.ts render|check <out>");
  await prisma.$disconnect();
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
