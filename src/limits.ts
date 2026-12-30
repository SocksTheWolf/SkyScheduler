/*********************************************************/
/****                APPLICATION LIMITS               ****/
/*********************************************************/

// minimum length of a post
export const MIN_LENGTH: number = 1;
// max amount of iterations a single repost rule can have
export const MAX_REPOST_INTERVAL: number = 15;
// max amount of time content can be reposted over
export const MAX_REPOST_DAYS: number = 10;
// max amount of posts per thread
export const MAX_POSTS_PER_THREAD: number = 10;
// the maximum amount of repost posts (content not made from the app) an account can have at any one time.
export const MAX_REPOST_POSTS: number = 60;
// a limit for the maximum number of repost rules a single post can have
export const MAX_REPOST_RULES_PER_POST: number = 10;
// Max length of a repost title
export const MAX_REPOST_TITLE_LENGTH: number = 100;
// How far in the future can a post be scheduled in years.
export const MAX_FUTURE_DATE_VALUE: number = 2.2;

/** Storage settings **/
/* ------------------ */
// How much of the content we keep in the DB after a post has been made.
// (Only if TRUNCATE_POSTED_CONTENT is true)
export const MAX_POSTED_LENGTH: number = 50;

// how long we should hold onto a posted post that has no additional updates (no reposts, etc)
export const MAX_HOLD_DAYS_BEFORE_PURGE: number = 21;

/** Account settings **/
/* ------------------ */
// Dashboard password length settings
export const MIN_DASHBOARD_PASS: number = 8;
export const MAX_DASHBOARD_PASS: number = 30;

// How long between when we detect an account session is no longer valid
// and when we force the user to log back in
// (this is in seconds)
export const ACCOUNT_EXPIRE_FORCE_LOGOUT: number = 5;

/** Media content **/
/* --------------- */
// if gifs should be allowed to upload (this does require video processing on bsky end)
export const GIF_UPLOAD_ALLOWED: boolean = false;
// max length of an animated gif in minutes
// gifs are big so this has a separate configurable setting
export const MAX_GIF_LENGTH: number = 1;

// the maximum size of an image file to generate a thumbnail for, in MB.
// generation is done on client side using canvas elements, so keep this low for mobile.
export const MAX_THUMBNAIL_SIZE: number = 15;

// the maximum width of an image in pixels (this is used to clamp when compressing)
// set to 0 to uncap the limit
// NOTE: the higher this value, the more likely that the images will fail to compress properly.
export const MAX_IMAGE_WIDTH: number = 3000;

/** AutoSuggest Settings **/
/* ---------------------- */
// max amount of returns from bsky handle search
export const BSKY_NAME_LOOKUP_LIMIT: number = 8; // 8 is the same value bsky uses
// number of characters to activate a bsky handle search
export const BSKY_NAME_TYPE_AHEAD_CHARS: number = 2;

/*********************************************************/
/**** INTERNAL/SERVICE LIMITS, DO NOT CHANGE DIRECTLY ****/
/*********************************************************/

// internal calculation values, pulled from above
export const MAX_REPOST_INTERVAL_LIMIT: number = MAX_REPOST_INTERVAL + 1;
export const MAX_REPOST_IN_HOURS: number = (MAX_REPOST_DAYS * 24) + 1;

// used in rendering the value so that it looks nice for the user
// not used in the actual calculations.
export const FUZZY_MAX_FUTURE_DATE: number = MAX_FUTURE_DATE_VALUE > 1 ? Math.floor(MAX_FUTURE_DATE_VALUE) : MAX_FUTURE_DATE_VALUE;

// Helper conversion math
export const MB_TO_BYTES: number = 1000 * 1000;
export const TO_SEC: number = 60;
export const TO_MS: number = TO_SEC * 1000;

// Max post length limit via
// https://github.com/bluesky-social/social-app/blob/b38013a12ff22a3ebd3075baa0d98bc96302a316/src/lib/constants.ts#L63
export const MAX_LENGTH: number = 300;

// Alt text limit via
// https://github.com/bluesky-social/social-app/blob/b38013a12ff22a3ebd3075baa0d98bc96302a316/src/lib/constants.ts#L69
export const MAX_ALT_TEXT: number = 2000;

// External image limit value via
// https://github.com/bluesky-social/social-app/blob/a13550674cdaff56c5294b780d9d5f956dfde5c7/lexicons/app/bsky/embed/external.json#L72
export const BSKY_THUMB_SIZE_LIMIT_IN_MB: number = 1;

// Image limit values via
// https://github.com/bluesky-social/social-app/blob/b236f274c3524a0e091a12741b6b3855ae9283ef/src/lib/constants.ts#L102
export const BSKY_IMG_SIZE_LIMIT_IN_MB: number = 2;
export const BSKY_IMG_MIME_TYPES: string[] = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/heic",
  "image/bmp",
  "image/avif",
  "image/svg+xml",
];

// Used for human readable display
export const BSKY_IMG_FILE_EXTS: string[] = ["png", "jpg", "jpeg", "bmp", "webp", "heic", "svg"];
export const BSKY_IMG_FILE_EXTS_STR: string = BSKY_IMG_FILE_EXTS.join(", ");

// BSky limits that are inferred
export const BSKY_MIN_USERNAME_LENGTH: number = 4;
export const BSKY_MAX_USERNAME_LENGTH: number = 256; // since these are domains, they should be about 256
export const BSKY_MAX_APP_PASSWORD_LENGTH: number = 20;

// BSky Tag limits
export const MAX_POST_TAGS: number = 8;
export const MAX_TAG_LENGTH: number = 64;

// max amount of videos per post
export const MAX_VIDEOS_PER_POST: number = 1;
// max number of images per post
export const MAX_IMAGES_PER_POST: number = 10;
// max uploadable objects per post
export const MAX_FILES_PER_POST: number = Math.max(MAX_VIDEOS_PER_POST, MAX_IMAGES_PER_POST);
// max quote posts/lists/feeds per post
export const MAX_RECORDS_PER_POST: number = 1;
// max number of weblinks per post
export const MAX_WEBLINKS_PER_POST: number = 1;
// max extra data that can be added to a post
export const MAX_METADATA_PER_POST: number = Math.max(MAX_WEBLINKS_PER_POST, MAX_RECORDS_PER_POST);
// max amount of embed data per post object (you can have 1 extra data + the max amount of files)
export const MAX_EMBEDS_PER_POST: number = MAX_METADATA_PER_POST + MAX_FILES_PER_POST;

// the max number of associatedRefs that a weblink can have.
// This is very egregious, and is only done to lower down any potential abuse.
export const MAX_ASSOCIATEDREFS_PER_LINK: number = 100;

// Video limits values via
// https://github.com/bluesky-social/social-app/blob/b38013a12ff22a3ebd3075baa0d98bc96302a316/src/lib/constants.ts#L184
export const BSKY_VIDEO_MAX_DURATION: number = 3; // in minutes
// NOTE: this is still at 100MB due to reliability concerns, also we have no multipart upload support atm
// but dropzone technically could support it.
export const BSKY_VIDEO_MAX_SIZE_IN_MB: number = 100;

// At some point in time, bsky made it so that video blob refs can only ever reference MP4.
// no backwards compatibility, no notice. Awesome. Super.
export const BSKY_VIDEO_MIME_TYPES: string[] = ["video/mp4"];

export const BSKY_VIDEO_FILE_EXTS: string[] = ["mp4"];

// these are all offset by 4 bytes
export const MP4_VIDEO_OFFSET_BYTES: number = 4;
export const MP4_VIDEO_BYTES = [
  [0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d], // ISO Base Media file (MPEG-4) v1
  [0x66, 0x74, 0x79, 0x70, 0x6d, 0x70, 0x34, 0x32], // mp42
  // (idk what these are but show up on filesigs for mp4, so...)
  // https://www.garykessler.net/library/file_sigs_GCK_latest.html
  [0x66, 0x74, 0x79, 0x70, 0x4d, 0x53, 0x4e, 0x56], // mp4 file_2
  [0x66, 0x74, 0x79, 0x70, 0x33, 0x67, 0x70, 0x35]  // mp4 file_1
];
export const MP4_VIDEO_HEADER_SIZE = MP4_VIDEO_BYTES[0].length;
export const MP4_VIDEO_HEADER_BUFFER_SIZE = MP4_VIDEO_HEADER_SIZE + MP4_VIDEO_OFFSET_BYTES;

// Used for human readable display
export const BSKY_GIF_MIME_TYPES: string[] = ["image/gif"];

// Used for human readable display
// eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
export const BSKY_VIDEO_FILES_STR: string = ((GIF_UPLOAD_ALLOWED) ?
  [...BSKY_VIDEO_FILE_EXTS, "animated gif"] : BSKY_VIDEO_FILE_EXTS).join(", ");

// Max size of files that can go to R2 without doing multipart uploads
export const R2_FILE_SIZE_LIMIT_IN_MB: number = 100;
export const R2_FILE_SIZE_LIMIT: number = R2_FILE_SIZE_LIMIT_IN_MB * MB_TO_BYTES;
export const BSKY_IMG_SIZE_LIMIT: number = BSKY_IMG_SIZE_LIMIT_IN_MB * MB_TO_BYTES;
export const BSKY_THUMB_SIZE_LIMIT: number = BSKY_THUMB_SIZE_LIMIT_IN_MB * MB_TO_BYTES;
export const BSKY_VIDEO_SIZE_LIMIT_IN_MB: number = Math.min(R2_FILE_SIZE_LIMIT_IN_MB, BSKY_VIDEO_MAX_SIZE_IN_MB);
export const BSKY_VIDEO_SIZE_LIMIT: number = BSKY_VIDEO_SIZE_LIMIT_IN_MB * MB_TO_BYTES;
export const BSKY_VIDEO_LENGTH_LIMIT: number = BSKY_VIDEO_MAX_DURATION * TO_SEC;
export const MAX_GIF_LENGTH_LIMIT: number = MAX_GIF_LENGTH * TO_SEC;
// Limits for Cloudflare Images
export const CF_IMAGES_FILE_SIZE_LIMIT_IN_MB: number = 70;
export const CF_IMAGES_FILE_SIZE_LIMIT: number = CF_IMAGES_FILE_SIZE_LIMIT_IN_MB * MB_TO_BYTES;
export const CF_IMAGES_MAX_DIMENSION: number = 10000;
// Limits for Cloudflare KV
export const CF_KV_MIN_TTL: number = 60;