//import { fileTypeFromStream } from "file-type";
import { imageDimensionsFromStream } from "image-dimensions";
import {
  BSKY_IMG_MIME_TYPES, BSKY_VIDEO_MIME_TYPES,
  BSKY_VIDEO_SIZE_LIMIT,
  BSKY_VIDEO_SIZE_LIMIT_IN_MB,
  CF_IMAGES_FILE_SIZE_LIMIT,
  CF_IMAGES_FILE_SIZE_LIMIT_IN_MB,
  CF_IMAGES_MAX_DIMENSION,
  MP4_VIDEO_BYTES,
  MP4_VIDEO_HEADER_BUFFER_SIZE,
  MP4_VIDEO_OFFSET_BYTES,
  R2_FILE_SIZE_LIMIT,
  R2_FILE_SIZE_LIMIT_IN_MB
} from "../limits";

interface FileObjectProcess {
  success: boolean;
  error?: string;
}

const checkVideoBytes = async (stream: ReadableStream<Uint8Array>): Promise<boolean> => {
  let totalLength = 0;
  const holdingArrays: Uint8Array[] = [];
  // pull some chunks
  for await (const chunk of stream.values({ preventCancel: true })) {
    totalLength += chunk.length;
    holdingArrays.push(chunk);
    // we'll probably get this on the first chunk tbh.
    if (totalLength >= MP4_VIDEO_HEADER_BUFFER_SIZE) {
      break;
    }
  }

  // prevent too small of buffers
  if (totalLength < MP4_VIDEO_HEADER_BUFFER_SIZE) {
    return false;
  }

  // now that we have all the chunks we need, dump into a single array
  const buffer = new Uint8Array(totalLength);
  for (let i = 0; i < holdingArrays.length; ++i) {
    if (i == 0) {
      buffer.set(holdingArrays[0]);
      continue;
    }
    buffer.set(holdingArrays[i], holdingArrays[i-1].length);
  }

  // now check to see if this is an mp4
  for (const file_header_bytes of MP4_VIDEO_BYTES) {
    const headerLength = file_header_bytes.length;
    for (let i = 0; i < headerLength; ++i) {
      if (buffer[MP4_VIDEO_OFFSET_BYTES + i] !== file_header_bytes[i]) {
        break;
      }
      // if we are on the last byte, we can say that we matched
      if (i == headerLength - 1) {
        //console.debug(`matched with ${file_header_bytes[i]}`);
        return true;
      }
    }
  }
  return false;
};

export class FileObject {
  public size: number;
  public type: string;
  public name: string;
  public width?: number;
  public height?: number;
  private stream: ReadableStream<Uint8Array>|null;
  private request: Request;

  constructor(req: Request) {
    if (req.body === null)
      throw new Error("unexpected empty object");
    this.name = "";
    this.size = 0;
    /*
    this.size = Number(req.headers.get("Uploaded-Size") ?? 0);
    if (this.size <= 0)
      throw new Error("file is an invalid size");
    if (this.size > R2_FILE_SIZE_LIMIT)
      throw new Error(`max file size is ${R2_FILE_SIZE_LIMIT_IN_MB}MB`);
    this.name = req.headers.get("Uploaded-Name") ?? "";
    if (this.name === "")
      throw new Error("missing file data, please clear cache");
    */
    this.request = req;
    this.type = "";
    this.stream = null;
  }
  async process(): Promise<FileObjectProcess> {
    const formData = (await this.request.formData());
    if (!formData.has("file"))
      return {success: false, error: "upload error, refresh or try again"};

    // I'm pretty sure this is just as bad, but I can no longer
    // check the upload anymore.
    const rawData = formData.get("file");
    if (typeof rawData === "string" || rawData === null)
      return {success: false, error: "data is not a file"};

    this.size = rawData.size, this.type = rawData.type.toLowerCase(), this.name = rawData.name;

    if (this.size <= 0)
      return {success: false, error: "file is an invalid size"};
    if (this.size > R2_FILE_SIZE_LIMIT)
      return {success: false, error: `max file size is ${R2_FILE_SIZE_LIMIT_IN_MB}MB`};

    const data = rawData.stream();
    // this will make two splits
    // 0 - for the entire file
    // 1 - for all metadata reads
    const branchedStream: ReadableStream<Uint8Array>[] = data.tee();

    // store the stream
    this.stream = branchedStream[0];

    // 0 - for reading the type (unused atm)
    // 1 - for whatever the internal process needs to read
    const teeStream = branchedStream[1].tee();

    const internalProcess = async () => {
      const dataStream: ReadableStream<Uint8Array> = teeStream[1];

      // if image
      if (BSKY_IMG_MIME_TYPES.includes(this.type)) {
        if (this.size > CF_IMAGES_FILE_SIZE_LIMIT) {
          return { success: false, error:  `max image upload size is ${CF_IMAGES_FILE_SIZE_LIMIT_IN_MB}MB` };
        }

        const imageMetaData = await imageDimensionsFromStream(dataStream);
        if (imageMetaData === undefined) {
          return { success: false, error: "image data could not be processed" };
        }

        // if the image is over the cf image transforms, then return an error.
        if (imageMetaData.width > CF_IMAGES_MAX_DIMENSION || imageMetaData.height > CF_IMAGES_MAX_DIMENSION) {
          return { success: false, error: "image dimensions are too large to autosize. make sure your files fit the limits." };
        }
        this.width = imageMetaData.width;
        this.height = imageMetaData.height;

        return { success: true };
      // video
      } else if (BSKY_VIDEO_MIME_TYPES.includes(this.type)) {
        if (this.size > BSKY_VIDEO_SIZE_LIMIT) {
          return { success: false, error: `max video size is ${BSKY_VIDEO_SIZE_LIMIT_IN_MB}MB` };
        }
        if (!(await checkVideoBytes(dataStream))) {
          return { success: false, error: "detected non-h.264 mp4 video format" };
        }
        return { success: true };
      }
      return { success: false, error: "unable to push to R2" };
    };

    // Determine the file type
    /*const typeInfer = await fileTypeFromStream(teeStream[0], {maxBufferSize: 5 * 1024});
    if (typeInfer === undefined) {
      return { success: false, error: "unsupported file type"};
    }

    this.type = typeInfer.mime.toLowerCase();*/
    const processResult = await internalProcess();
    // kill our metadata tees, we don't need them anymore.
    try {
      await Promise.all([teeStream[0].cancel(), teeStream[1].cancel(), branchedStream[1].cancel()]);
    } catch (_ex) {
      // nothing, I don't really care about what happens else here, we're exiting.
    }
    return processResult;
  };
  get file(): ReadableStream<Uint8Array> {
    return this.stream!;
  }
}