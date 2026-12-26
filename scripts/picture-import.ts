import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { mutateWithHistory } from "../lib/audit";
import { deleteObjects, putObject } from "../lib/storage/client";
import { generateDerivatives, probeImage } from "../lib/storage/derivatives";
import { buildObjectKey } from "../lib/storage/keys";
import { pictureTag, textProblems, type Picture } from "./report-content-2026-12";

const PROBED_MIME_TYPES: Readonly<Record<string, string>> = { jpeg: "image/jpeg", jpg: "image/jpeg" };

export function picturesDir(argv: readonly string[]): string | null {
  const at = argv.indexOf("--pictures");
  return at === -1 ? null : (argv[at + 1] ?? null);
}

export function pictureListProblems(pictures: readonly Picture[]): string[] {
  const problems: string[] = [];
  const files = new Set<string>();
  for (const picture of pictures) {
    if (files.has(picture.file)) problems.push(`${picture.file}: listed twice`);
    files.add(picture.file);
    if (!/^[a-z0-9-]+\.jpg$/.test(picture.file)) problems.push(`${picture.file}: not a plain .jpg file name`);
    if (!/^[0-9a-f]{64}$/.test(picture.sha256)) problems.push(`${picture.file}: not a sha256`);
    for (const [field, text] of [["alt", picture.alt], ["caption", picture.caption], ["credit", picture.credit]] as const) {
      problems.push(...textProblems(`${picture.file} ${field}`, text));
    }
  }
  return problems;
}

export interface CheckedPicture {
  picture: Picture;
  bytes: Buffer;
  mimeType: string;
  width: number;
  height: number;
}

export async function readPicture(dir: string | null, picture: Picture): Promise<CheckedPicture | string> {
  if (!dir) return "pass --pictures <folder> to read it";
  const file = path.join(dir, picture.file);
  if (!existsSync(file)) return `not in ${dir}`;
  const bytes = readFileSync(file);
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  if (sha256 !== picture.sha256 || bytes.byteLength !== picture.bytes) return "not the file this script was written for (its hash differs)";
  const probe = await probeImage(bytes);
  const mimeType = probe?.format ? PROBED_MIME_TYPES[probe.format] : undefined;
  if (!probe || !mimeType) return "not a JPEG picture";
  return { picture, bytes, mimeType, width: probe.width, height: probe.height };
}

export async function importPicture({ picture, bytes, mimeType, width, height }: CheckedPicture, userAgent: string): Promise<string> {
  const objectKey = buildObjectKey({ namespace: "media", fileName: picture.file });
  await putObject({ key: objectKey, body: bytes, contentType: mimeType });
  const derived = await generateDerivatives({ originalKey: objectKey, bytes });
  try {
    const created = await mutateWithHistory<{ id: string }>(
      { actor: null, userAgent },
      { action: "UPLOAD", entityType: "MediaAsset", entityLabel: picture.file, summary: `Imported as a site picture: ${picture.source}` },
      async (tx) => {
        const asset = await tx.orm.public.MediaAsset.create({
          kind: "IMAGE",
          objectKey,
          fileName: picture.file,
          mimeType,
          byteSize: bytes.byteLength,
          width: derived.width > 0 ? derived.width : width,
          height: derived.height > 0 ? derived.height : height,
          checksum: picture.sha256,
          blurDataUrl: derived.blurDataUrl,
          altText: picture.alt,
          caption: picture.caption,
          credit: picture.credit,
          tags: [pictureTag(picture)],
          folderId: null,
          uploaderId: null
        });
        if (derived.variants.length > 0) {
          await tx.orm.public.MediaVariant.createAndCount(derived.variants.map((variant) => ({ assetId: asset.id, ...variant })));
        }
        return asset;
      }
    );
    return created.id;
  } catch (error) {
    const cleanup = await deleteObjects([objectKey, ...derived.variants.map((variant) => variant.objectKey)]);
    if (cleanup.failed.length > 0) console.error(`  ${cleanup.failed.length} stored file(s) of ${picture.file} could not be removed`, cleanup.failed);
    throw error;
  }
}
