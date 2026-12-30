import * as z from "zod/v4";
import { MAX_POST_TAGS, MAX_TAG_LENGTH } from "../limits";

export const TagsSchema = z.object({
  tags: z.array(
    z.string().max(MAX_TAG_LENGTH, "tag is too long")
  ).max(MAX_POST_TAGS).optional()
});