import { ANNOUNCEMENT_PICTURE, ANNOUNCEMENT_PICTURE_SINGLE } from "@/lib/newsletter/email-announcement";
import { DISPATCH_CRAFT_IMAGE, DISPATCH_MOSAIC, DISPATCH_STORY_IMAGE } from "@/lib/newsletter/email-dispatch";
import { FIELD_NOTES_AVATAR, FIELD_NOTES_HERO, FIELD_NOTES_MORE, FIELD_NOTES_PAIR, FIELD_NOTES_PAIR_SINGLE } from "@/lib/newsletter/email-field-notes";
import { INVITATION_BANNER, INVITATION_SPEAKER } from "@/lib/newsletter/email-invitation";
import { mosaicSlots } from "@/lib/newsletter/email-kit";
import { SPOTLIGHT_ARCHIVE_IMAGE, SPOTLIGHT_MOSAIC, SPOTLIGHT_RELATED_IMAGE } from "@/lib/newsletter/email-spotlight";

/**
 * Every box a designed newsletter draws a picture in.
 *
 * The public picture route (app/(site)/newsletter/media) names its size in the URL, and it may only
 * ever cut one of these. Without the list, anybody could ask for a picture at any size and fill the
 * bucket with crops nobody sends.
 */

export interface EmailImageBox {
  width: number;
  height: number;
}

const mosaics = [DISPATCH_MOSAIC, SPOTLIGHT_MOSAIC].flatMap((mosaic) =>
  [1, 2, 3].flatMap((count) => mosaicSlots(count, mosaic.bigWidth, mosaic.height))
);

export const EMAIL_IMAGE_BOXES: readonly EmailImageBox[] = [
  ...mosaics,
  DISPATCH_STORY_IMAGE,
  DISPATCH_CRAFT_IMAGE,
  FIELD_NOTES_HERO,
  FIELD_NOTES_PAIR,
  FIELD_NOTES_PAIR_SINGLE,
  FIELD_NOTES_MORE,
  FIELD_NOTES_AVATAR,
  SPOTLIGHT_ARCHIVE_IMAGE,
  SPOTLIGHT_RELATED_IMAGE,
  INVITATION_BANNER,
  INVITATION_SPEAKER,
  ANNOUNCEMENT_PICTURE,
  ANNOUNCEMENT_PICTURE_SINGLE
].filter((box, index, all) => all.findIndex((other) => other.width === box.width && other.height === box.height) === index);

export function isEmailImageBox(box: EmailImageBox): boolean {
  return EMAIL_IMAGE_BOXES.some((known) => known.width === box.width && known.height === box.height);
}
