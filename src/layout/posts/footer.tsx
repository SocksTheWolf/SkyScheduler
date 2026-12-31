import { raw } from "hono/html";
import type { Post } from "../../classes/post";
import type { BaseElementProps } from "../../types";
import { RepostCountElement } from "./repostData";

interface PostDataFooterOptions extends BaseElementProps {
  content: Post;
  posted: boolean;
};

export default function PostDataFooter(props: PostDataFooterOptions) {
  const content: Post = props.content;
  const hasPosted: boolean = props.posted;
  return (<footer><small>
    <a class="secondary postLink" hidden={!hasPosted} tabindex={hasPosted ? undefined : -1}
      data-uri={content.uri}
      href={content.getURI() ?? undefined}
      target="_blank" title="link to post">{content.isRepost ? "Repost on" : "Posted on"}</a>
    <span hidden={hasPosted}>Scheduled for</span>:
    &nbsp;<span class="contentPostDate timestamp" repost={content.isRepost ? true : undefined}>{raw(content.scheduledDate!)}</span>
    {content.hasEmbeds() ? ` | Embeds: ${content.embedContent!.length}` : null}
    {content.hasTags() ? raw(` | Tags: <small>${content.tags!.join(", ")}</small>`) : null}
    <RepostCountElement id={content.uuid} count={content.repostCount} repostInfo={content.repostInfo} />
  </small></footer>);
};