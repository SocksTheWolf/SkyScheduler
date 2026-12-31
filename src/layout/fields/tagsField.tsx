import { MAX_POST_TAGS, MAX_TAG_LENGTH } from "../../limits";

interface TagsInputFieldProps {
  id: string;
  class?: string;
  showLabel?: boolean;
  hideDescription?: boolean;
}

export default function TagsInputField(props: TagsInputFieldProps) {
  return (<>
    {props.showLabel ? <label id="post-tags-label" for={props.id}>Post Tags</label> : undefined}
    <input id={props.id} class={props.class} type="text" spellcheck={false} maxlength={MAX_TAG_LENGTH} placeholder="Enter tag" />
    <small class="smallLabel">You can enter up to {MAX_POST_TAGS} optional tags, each a max of {MAX_TAG_LENGTH} characters long.
      <span class={props.hideDescription ? "hidden" : undefined}>
        &nbsp;These will be invisible but added to your post data for search, feeds & organization.
      </span>
    </small>
  </>);
}