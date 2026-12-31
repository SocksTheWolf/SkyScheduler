import { Hono } from "hono";
import isEmpty from "just-is-empty";
import { FileObject } from "../classes/fileObject";
import type { Post } from "../classes/post";
import { CAN_EDIT_REPOST_RULES } from "../config";
import { PostOOBSwapOption } from "../enums";
import { PostEdit } from "../layout/editPost";
import { PostHTML } from "../layout/post";
import { ScheduledPostList } from "../layout/postList";
import { RepostDataPopover } from "../layout/repostEditor";
import { authMiddleware, authMiddlewareHTML } from "../middleware/auth";
import { maintainMiddleware, maintainMiddlewareHTML } from "../middleware/maintenanceMode";
import { rateLimit } from "../middleware/rateLimit";
import { sessionMiddleware } from "../middleware/session";
import type {
  CreateObjectResponse, CreatePostQueryResponse,
  DeleteResponse, EditPostChanges, HonoBase
} from "../types";
import { getMentionsFromContent } from "../utils/bsky/mentions";
import {
  createPost,
  createRepost,
  deletePost,
  deleteRepostRule,
  getPostById,
  getPostByIdWithReposts,
  updatePostForUser,
} from "../utils/dbQuery";
import { isAltEditableType, isUUIDValid } from "../utils/helpers";
import { requestDeleteFromR2, uploadFileR2 } from "../utils/r2Query";
import { handlePostNowTask } from "../utils/scheduler";
import { FileDeleteSchema } from "../validation/mediaSchema";
import { EditSchema } from "../validation/postSchema";

export const post = new Hono<HonoBase>();
post.use(sessionMiddleware);

// Create media upload
post.post("/upload", authMiddleware, maintainMiddleware, async (c) => {
  let fileData;
  try {
    fileData = new FileObject(c.req.raw);
    const resp = await fileData.process();
    if (!resp.success) {
      return c.json(resp, 400);
    }
  } catch (ex) {
    return c.json({success: false, error: String(ex)}, 400);
  }
  const fileUploadResponse = await uploadFileR2(c, fileData, c.get("userId"));
  if (!fileUploadResponse.success)
    return c.json(fileUploadResponse, 400);
  else
    return c.json(fileUploadResponse, 200);
});

// Delete an upload
post.delete("/upload", authMiddleware, maintainMiddleware, async (c) => {
  const body = await c.req.json();

  // Validate that this is a legitimate key
  const validation = FileDeleteSchema.safeParse(body);
  if (!validation.success) {
    return c.json({ ok: false, msg: validation.error.toString() }, 402);
  }

  const { content } = validation.data;
  const deleteRequest = await requestDeleteFromR2(c, content);
  if (deleteRequest)
    return c.json({"ok": true, "msg": "deleted file"}, 200);
  else
    return c.json({"ok": false, "msg": "unable to delete file"}, 400);
});

// Create post
post.post("/create", authMiddleware, maintainMiddleware, rateLimit({ limiter: "POST_LIMITER" }), async (c) => {
  const response: CreatePostQueryResponse = await c.req.json().then((body) => createPost(c, body));
  if (!response.ok) {
    return c.json({ ok: false, msg: response.msg }, 400);
  } else if (response.postNow && response.postId) {
    // Handling posting right now.
    const postInfo: Post | null = await getPostById(c, response.postId);
    if (!isEmpty(postInfo)) {
      if (!(await handlePostNowTask(c, postInfo!)))
        return c.json({ ok: false, msg: "Unable to post now, will try again during next nearest posting time" }, 406);
      return c.json({ ok: true, msg: "Created Post!", id: response.postId });
    } else {
      return c.json({ ok: false, msg: "Unable to get post content, post may have been lost" }, 401);
    }
  }
  return c.json({ ok: true, msg: "Post scheduled successfully!", id: response.postId });
});

// Create repost
post.post("/create/repost", authMiddleware, maintainMiddleware, rateLimit({ limiter: "REPOST_LIMITER" }), async (c) => {
  const response: CreateObjectResponse = await c.req.json().then((body) => createRepost(c, body));
  if (!response.ok) {
    return c.json({ ok: false, msg: response.msg }, 400);
  }
  return c.json({ ok: true, msg: "Retweet scheduled successfully!", id: response.postId });
});

// Get all posts
post.all("/all", authMiddlewareHTML, async (c) => {
  c.header("HX-Trigger-After-Swap", "updateTimestamps, sidebarButtons");
  c.header("HX-Trigger-After-Settle", "noPostsReloadWatch");
  return c.html(<ScheduledPostList ctx={c} />);
});

// Edit posts
post.get("/edit/:id", authMiddlewareHTML, maintainMiddlewareHTML, async (c) => {
  const { id } = c.req.param();
  if (isUUIDValid(id)) {
    const postInfo = await getPostById(c, id);
    if (postInfo !== null) {
      c.header("HX-Trigger-After-Swap", `{"editPost": "${id}"}`);
      return c.html(<PostEdit post={postInfo} />);
    }
  }
  c.header("HX-Trigger-After-Swap", "postMissing");
  return c.html(<></>, 404);
});

post.post("/edit/:id", authMiddlewareHTML, maintainMiddlewareHTML, async (c) => {
  const { id } = c.req.param();
  const swapErrEvents: string = "refreshPosts, scrollTop, scrollListTop";
  const postMissingEvent: string = swapErrEvents + ", postMissing";
  if (!isUUIDValid(id)) {
    c.header("HX-Trigger-After-Swap", postMissingEvent);
    return c.html(<b class="btn-error">Post was invalid</b>, 403);
  }

  const body = await c.req.json();
  const validation = EditSchema.safeParse(body);
  if (!validation.success) {
    return c.html(<b class="btn-error">New post had invalid data</b>, 403);
  }

  const { content, altEdits, tags } = validation.data;
  const originalPost = await getPostByIdWithReposts(c, id);
  // get the original data for the post so that we can just inline edit it via a push
  if (originalPost === null) {
    c.header("HX-Trigger-After-Settle", postMissingEvent);
    return c.html(<b class="btn-error">Could not find post to edit</b>, 404);
  }

  let hasEmbedEdits = false;
  if (originalPost.posted === true) {
    c.header("HX-Trigger-After-Settle", "scrollTop, postMissing");
    return c.html(<b class="btn-error">This post has already been posted</b>, 403);
  }

  // Handle alt text and stuffs
  if (altEdits !== undefined && !isEmpty(altEdits)) {
    // Check to see if this post had editable data
    if (!originalPost.hasEmbeds()) {
      c.header("HX-Trigger-After-Settle", swapErrEvents);
      return c.html(<b class="btn-error">Post did not have media content that was editable</b>, 403);
    }

    // Create an easy map to match content with quickly
    const editsMap = new Map<string, string>();
    altEdits.forEach((item) => {
      editsMap.set(item.content, item.alt);
    });

    // process and match up all of the alt text properly
    // eslint-disable-next-line @typescript-eslint/prefer-for-of
    for (let i = 0; i < originalPost.embedContent!.length; ++i) {
      const embedData = originalPost.embedContent![i];
      // if we have anything other than an image or video, skip it
      if (!isAltEditableType(embedData.type)) {
        continue;
      }
      // Check to see if this text was edited
      const newAltText = editsMap.get(embedData.content);
      if (newAltText !== undefined) {
        // it was
        originalPost.embedContent![i].alt = newAltText;
        hasEmbedEdits = true;
      }
    }
  }
  // If the user deleted all their tags, remove them.
  let newTags = tags;
  if (!isEmpty(originalPost.tags) && isEmpty(tags)) {
    newTags = [];
  }
  const newMentionsCache = await getMentionsFromContent(content, originalPost.mentionsCache);
  const payload: EditPostChanges = { content: content, tags: newTags, mentionsCache: newMentionsCache };
  // push edited embedContent.
  if (hasEmbedEdits)
    payload.embedContent = originalPost.embedContent;

  if (await updatePostForUser(c, id, payload)) {
    originalPost.content = content;
    originalPost.tags = newTags;
    c.header("HX-Trigger-After-Settle", `{"scrollListToPost": "${id}"}`);
    c.header("HX-Trigger-After-Swap", "postUpdatedNotice, updateTimestamps, sidebarButtons, scrollTop");
    return c.html(<PostHTML post={originalPost} oobSwap={PostOOBSwapOption.Full} />);
  }

  c.header("HX-Trigger-After-Settle", swapErrEvents);
  return c.html(<b class="btn-error">Failed to process edit</b>, 500);
});

post.get("/edit/:id/cancel", authMiddlewareHTML, maintainMiddlewareHTML, async (c) => {
  const { id } = c.req.param();
  if (!isUUIDValid(id))
    return c.html(<></>, 403);

  const postInfo = await getPostByIdWithReposts(c, id);
  // Get the original post to replace with
  if (postInfo !== null) {
    c.header("HX-Trigger-After-Swap", "updateTimestamps, sidebarButtons, scrollListTop, scrollTop");
    return c.html(<PostHTML post={postInfo} oobSwap={PostOOBSwapOption.Full} />);
  }

  // Refresh sidebar otherwise
  c.header("HX-Trigger-After-Swap", "refreshPosts, updateTimestamps, sidebarButtons, scrollListTop, scrollTop");
  return c.html(<b class="btn-error">Internal error occurred, reloading...</b>, 500);
});

// delete a post
post.delete("/delete/:id", authMiddlewareHTML, maintainMiddlewareHTML, async (c) => {
  const { id } = c.req.param();
  if (isUUIDValid(id)) {
    const response: DeleteResponse = await deletePost(c, id);
    if (response.success) {
      let triggerEvents = "resetIfThreading, updateTimestamps, accountViolations";
      if (response.wasThreadRoot) {
        triggerEvents += ", scrollTop";
      }
      const ThreadDeleteOOB = () => (<div hx-swap-oob={`delete:blockquote:has([data-root='${id}'])`}></div>);
      // hack enum system lol
      const postDeleteType = (response.wasThreadRoot) ? 2 : (response.isRepost) ? 1 : 0;
      c.header("HX-Trigger-After-Settle", `{"postDeletedType": ${postDeleteType}}`);
      c.header("HX-Trigger-After-Swap", triggerEvents);
      return c.html(<>{response.wasThreadRoot ? <ThreadDeleteOOB /> : null}</>, 200);
    }
  }
  c.header("HX-Trigger", "postFailedDelete");
  // mark the item as invisible anyways
  return c.html(<></>, 403);
});

// get the repost rule editor
post.get("/:id/repost", authMiddlewareHTML, maintainMiddlewareHTML, rateLimit({ limiter: "REPOST_EDITOR_OPEN_LIMITER", toast: true }), async (c) => {
  if (CAN_EDIT_REPOST_RULES) {
    const { id } = c.req.param();
    if (isUUIDValid(id)) {
      c.header("HX-Trigger-After-Swap", "updateTimestamps, showRepostPopover");
      return c.html(<RepostDataPopover ctx={c} id={id} />);
    }

    c.header("HX-Trigger-After-Swap", "postMissingEvent");
  }
  return c.html(<></>, 404);
});

// delete a post's repost rule
post.delete("/:id/repost/:scheduleId", authMiddlewareHTML, maintainMiddlewareHTML,
  rateLimit({limiter: "REPOST_EDIT_LIMITER", html: true, toast: true}),
  async (c) => {
    if (CAN_EDIT_REPOST_RULES) {
      const { id, scheduleId } = c.req.param();
      if (isUUIDValid(id) && isUUIDValid(scheduleId)) {
        const { success, postData } = await deleteRepostRule(c, id, scheduleId);
        if (success) {
          c.header("HX-Trigger-After-Swap", "repostScheduleDeleted, updateTimestamps, sidebarButtons");
          return c.html(<>
            <PostHTML post={postData!} oobSwap={PostOOBSwapOption.Full} />;
          </>, 200);
        }
      }
    }
    return c.html(<b class="btn-error">Internal error occurred</b>, 403);
});