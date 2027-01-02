import * as z from "zod/v4";
import { MAX_POST_TAGS, MAX_TAG_LENGTH } from "../limits";

export const TagsSchema = z.object({
  tags: z.array(
    z.string().max(MAX_TAG_LENGTH, "tag is too long")
      // remove any "bad" characters
      .transform((input) => input.replace(/[#|\W\s]/g, ""))
      // make sure the string after sanitization still has length
      .refine((newstr) => newstr.length > 1, {error: "invalid tag provided"})
  ).max(MAX_POST_TAGS).optional()
});