import type { NextRequest } from "next/server";
import type { Prisma } from "@prisma/client";

import { assertSameOrigin, badRequest, clientIp, notFound, ok, route, userAgent } from "@/lib/api";
import { mutateWithHistory, type AuditContext } from "@/lib/audit";
import { requireCapability } from "@/lib/auth/current-user";
import { prisma } from "@/lib/db";
import { canManageMedia } from "@/lib/permissions";
import { getObjectBytes, requireStorage } from "@/lib/storage/client";
import { DERIVABLE_MIME_TYPES, DERIVE_MAX_BYTES, generateDerivatives } from "@/lib/storage/derivatives";
import { formatBytes } from "@/lib/utils";

/**
 * "Make sizes again": rebuilds every smaller version of a picture from the file it already has.
 *
 * For a picture whose sizes failed, or that was stored before a size existed. The same pipeline as an
 * upload (lib/storage/derivatives.ts) writes each size to the same address it always has, so nothing
 * that links to one changes. Only the rows of the sizes that were written are swapped, in one
 * transaction with the audit entry; a size that failed keeps whatever it had, and nothing is deleted
 * from storage. Needs the same time and memory as media/complete, which `vercel.json` grants it.
 */
export const dynamic = "force-dynamic";

const VARIANT_SELECT = {
  select: { label: true, format: true, objectKey: true, width: true },
  orderBy: { width: "asc" as const }
};

export const POST = route(async (request: NextRequest, context: { params: Promise<{ id: string }> }) => {
  assertSameOrigin(request);
  const user = await requireCapability(
    canManageMedia,
    "Making the smaller versions again needs media manager access or higher. An administrator can raise yours."
  );
  requireStorage();

  const { id } = await context.params;
  const asset = await prisma.mediaAsset.findFirst({
    where: { id, deletedAt: null },
    select: {
      id: true,
      objectKey: true,
      fileName: true,
      mimeType: true,
      byteSize: true,
      width: true,
      height: true,
      variants: { select: { objectKey: true } }
    }
  });
  if (!asset) throw notFound("That file");

  if (!DERIVABLE_MIME_TYPES.has(asset.mimeType)) {
    throw badRequest("Smaller versions are only made of JPEG, PNG, WebP, AVIF, GIF and TIFF pictures, so nothing was changed.");
  }
  if (asset.byteSize > DERIVE_MAX_BYTES) {
    throw badRequest(
      `This picture is ${formatBytes(asset.byteSize)}, above the ${formatBytes(DERIVE_MAX_BYTES)} limit for making ` +
        "smaller versions, so nothing was changed. Replace it with a smaller copy to give it smaller versions."
    );
  }

  const bytes = await getObjectBytes(asset.objectKey);
  const result = await generateDerivatives({ originalKey: asset.objectKey, bytes });
  if (result.width === 0 || result.height === 0) {
    throw badRequest("The stored picture could not be read, so no smaller versions were made and nothing was changed.");
  }
  if (result.variants.length === 0) {
    throw badRequest("None of the smaller versions could be written to storage, so nothing was changed. Try again in a minute.");
  }
  const made = result.variants.map((variant) => variant.objectKey);
  const { blurDataUrl } = result;

  const auditContext: AuditContext = {
    actor: { id: user.id, email: user.email },
    ipAddress: clientIp(request),
    userAgent: userAgent(request)
  };

  const updated = await mutateWithHistory<Prisma.MediaAssetGetPayload<{ include: { variants: typeof VARIANT_SELECT } }>>(
    auditContext,
    {
      action: "UPDATE",
      entityType: "MediaAsset",
      entityLabel: asset.fileName,
      before: {
        width: asset.width,
        height: asset.height,
        variantObjectKeys: asset.variants.map((variant) => variant.objectKey)
      },
      summary: "Smaller versions made again"
    },
    async (tx) => {
      await tx.mediaVariant.deleteMany({
        where: {
          OR: [
            { objectKey: { in: made } },
            ...result.variants.map((variant) => ({ assetId: asset.id, label: variant.label, format: variant.format }))
          ]
        }
      });
      await tx.mediaAsset.update({
        where: { id: asset.id },
        data: {
          width: result.width,
          height: result.height,
          ...(blurDataUrl ? { blurDataUrl } : {})
        }
      });
      await tx.mediaVariant.createMany({
        data: result.variants.map((variant) => ({ assetId: asset.id, ...variant }))
      });
      return tx.mediaAsset.findUniqueOrThrow({ where: { id: asset.id }, include: { variants: VARIANT_SELECT } });
    }
  );

  return ok({
    ...updated,
    derivatives: { generated: result.variants.length, failed: result.failed, notes: [] as string[] }
  });
});
