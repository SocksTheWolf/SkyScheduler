const repostCheckbox = document.getElementById('makeReposts');
const postNowCheckbox = document.getElementById('postNow');
const scheduledDate = document.getElementById('scheduledDate');

const recordUrlBox = document.getElementById('recordBox');
const threadField = document.getElementById('threadInfo');
const postFormTitle = document.getElementById('postFormTitle')
let hasFileLimit = false;
let isPosting = false;
let fileData = new Map();
let waitingFiles = 0;

/* Sections for handling UI changes and modifications */
const sectionRetweet = document.getElementById('section-retweet');
const sectionSchedule = document.getElementById('section-postSchedule');
const sectionLinkAttach = document.getElementById("section-weblink");

function addOnUnloadBlocker() {
  window.onbeforeunload = function() {
    document.querySelectorAll(".fileDel").forEach((el) => {el.click();});
    // only way to get the alert box to not show up
    return undefined;
  }
}
function clearOnUnloadBlocker() {
  window.onbeforeunload = null;
}

function setFileData(fileName, data) {
  fileData.set(fileName, data);
  --waitingFiles;
}

const tagInput = buildTagEditor(document.getElementById("tags"));

let fileDropzone = new Dropzone("#fileUploads", {
  url: "/post/upload",
  autoProcessQueue: true,
  /* We add remove links ourselves */
  addRemoveLinks: false,
  maxFiles: FILE_DROP_MAX_FILES,
  dictMaxFilesExceeded: "max files",
  maxFilesize: FILE_DROP_MAX_SIZE,
  // We manually toggle thumbnail creation ourselves.
  createImageThumbnails: false,
  maxThumbnailFilesize: FILE_DROP_MAX_THUMB_SIZE,
  acceptedFiles: fileTypesSupported.toString()
});

// Fires whenever a post is made or the form needs to reset
document.addEventListener("resetPost", () => {
  postForm.reset();
  postForm.removeAttribute("disabled");
  // reset sections
  setElementVisible(sectionImageAttach, true);
  setElementVisible(sectionLinkAttach, true);
  toggleUploadGuidelines(true);
  setElementVisible(sectionRetweet, true);
  setElementVisible(sectionSchedule, true);
  setElementVisible(cancelThreadBtn.parentElement, false);
  postFormTitle.innerText = "Schedule New Post";
  // remove thread info data
  if (threadField.hasAttribute("parentpost")) {
    const postHighlight = getPostListElement(threadField.getAttribute("parentpost"));
    if (postHighlight) {
      postHighlight.classList.remove("highlight");
    }
  }
  threadField.removeAttribute("rootpost");
  threadField.removeAttribute("parentpost");
  threadField.removeAttribute("postid");
  showContentLabeler(false);
  setSelectDisable(repostCheckbox.parentElement, true);
  scheduledDate.value = "";
  setElementRequired(scheduledDate, true);
  setElementVisible(scheduledDate, true);
  setElementVisible(scheduledDate.nextElementSibling, true);
  showPostProgress(false);
  clearOnUnloadBlocker();
  content.removeEventListener("keydown", cancelThreadingKeyboard);
  repostCheckbox.checked = false;
  postNowCheckbox.checked = false;
  hasFileLimit = false;
  document.getElementById('urlCard').value = "";
  recordUrlBox.value = "";
  resetCounter("count");

  // reset tags
  tagInput.setTags([]);

  // Remove all data in the dropzone as well
  fileDropzone.removeAllFiles();
  // Clear the file data map
  fileData.clear();
  waitingFiles = 0;
  // unlock the file upload block
  isPosting = false;
});

fileDropzone.on("reset", () => {
  hasFileLimit = false;
  waitingFiles = 0;
  clearOnUnloadBlocker();
  showContentLabeler(false);
  setElementVisible(sectionLinkAttach, true);
  toggleUploadGuidelines(true);
});

fileDropzone.on("addedfile", file => {
  if (hasFileLimit === true || isPosting === true) {
    fileDropzone.removeFile(file);
    if (isPosting)
      pushToast("Not allowed to add files while posting", false);
    else
      pushToast("Maximum number of files reached", false);
    return;
  }
  // Increase the number of waiting to be processed files.
  ++waitingFiles;
  setElementVisible(sectionLinkAttach, false);
  toggleUploadGuidelines(false);
  const buttonHolder = Dropzone.createElement("<fieldset role='group' class='file-item-group'></fieldset>");
  const removeButton = Dropzone.createElement("<button class='fileDel clicker outline btn-error' disabled><small>Remove file</small></button>");
  const addAltText = Dropzone.createElement("<button class='outline clicker' disabled><small>Add Alt Text</small></button><br />");

  addAltText.addEventListener("click", function(e) {
    e.preventDefault();
    e.stopPropagation();
    openAltText(file, addAltText, () => {
      return fileData.get(file.name).alt;
    }, (newAltText) => {
      const existingData = fileData.get(file.name);
      existingData.alt = newAltText;
      fileData.set(file.name, existingData);
    });
  });

  // Listen to the click event
  removeButton.addEventListener("click", function(e) {
    // Make sure the button click doesn't submit the form:
    e.preventDefault();
    e.stopPropagation();

    // Remove the file
    fetch('/post/upload', {
        method: 'DELETE',
        keepalive: true,
        body: JSON.stringify({"content": fileData.get(file.name).content })
    }).then(async response => {
      const data = await response.json();
      if (!data.ok) {
        const errText = translateErrorObject(data.msg, `Unknown Error`);
        pushToast(`Unable to delete file ${file.name}! ${errText}`, false);
      } else {
        fileData.delete(file.name);
        fileDropzone.removeFile(file);
        if (!removeButton.hasAttribute("bad"))
          pushToast(`Deleted file ${file.name}`, true);
      }
      if (fileData.length == 0) {
        setElementVisible(sectionLinkAttach, true);
        toggleUploadGuidelines(true);
      }
    });
  });
  if (imageTypes.includes(file.type) || videoTypes.includes(file.type))
    buttonHolder.appendChild(addAltText);

  buttonHolder.appendChild(removeButton);
  file.previewElement.appendChild(buttonHolder);
});
fileDropzone.on("success", function(file, response) {
  const deleteFileOnError = () => {
    const delButton = file.previewElement.querySelectorAll(".fileDel")[0];
    delButton.removeAttribute("disabled");
    --waitingFiles;
    delButton.setAttribute("bad", true);
    delButton.click();
  };
  const deleteFileIfLengthOver = (length, max) => {
    if (length > max) {
      pushToast(`${file.name} is over the max duration by ${(length - max).toFixed(2)} seconds`, false);
      deleteFileOnError();
      return true;
    }
    return false;
  }
  // show the labels
  showContentLabeler(true);
  toggleUploadGuidelines(false);
  const fileIsImage = imageTypes.includes(file.type);
  const fileIsVideo = videoTypes.includes(file.type);
  const fileIsGif = gifTypes.includes(file.type);
  console.log(`Adding ${file.name} (${file.type}) to the fileData map with size: ${response.fileSize} at quality ${response.qualityLevel || 100}`);
  if (fileIsVideo) {
    let isBlobURL = false;
    // Attempt to process the video type
    const videoTag = document.createElement("video");
    videoTag.setAttribute("hidden", true);
    let videoObjectURL;
    try {
      videoObjectURL = URL.createObjectURL(file);
      isBlobURL = true;
    } catch {
      videoObjectURL = `/preview/file/${response.data}`;
    }
    const cleanupVideoTag = () => {
      videoTag.removeAttribute("src");
      if (isBlobURL)
        URL.revokeObjectURL(videoObjectURL);
      videoTag.remove();
    };
    videoTag.setAttribute("src", videoObjectURL);
    // push things into the content map so we can delete easier
    setFileData(file.name, {content: response.data, type: VIDEO_DATA_TYPE});
    videoTag.addEventListener("loadedmetadata", () => {
      const videoDuration = videoTag.duration;
      // if we hit the video file limit, delete any other files that we were processing
      if (hasFileLimit) {
        deleteFileOnError();
        pushToast(`Deleting ${file.name}, only one video file per post allowed`, false);
      } else if (!deleteFileIfLengthOver(videoDuration, MAX_VIDEO_LENGTH)) {
        setFileData(file.name, {content: response.data, type: VIDEO_DATA_TYPE,
          height: videoTag.videoHeight, width: videoTag.videoWidth, duration: videoDuration });
        hasFileLimit = true;
      }
      cleanupVideoTag();
    });
    videoTag.addEventListener("error", () => {
      pushToast(`Unable to process ${file.name}, decoder error occurred`, false);
      deleteFileOnError();
      cleanupVideoTag();
    });
    document.body.appendChild(videoTag);
  } else if (fileIsGif) {
    const imgObj = new Image();
    const gifImgURL = URL.createObjectURL(file);
    // This is in seconds, I can't really explain it without trying to go into the gif format myself.
    // from https://stackoverflow.com/a/74236879
    const getGifDuration = (ab) => {
      const uint8 = new Uint8Array(ab);
      let duration = 0;
      try {
        for (let i = 0, len = uint8.length; i < len; i++) {
          if (uint8[i] == 0x21 && uint8[i + 1] == 0xF9
            && uint8[i + 2] == 0x04 && uint8[i + 7] == 0x00)
          {
            const delay = (uint8[i + 5] << 8) | (uint8[i + 4] & 0xFF)
            duration += delay < 2 ? 10 : delay
          }
        }
        return duration / 100;
      } catch(err) {
        console.error(`Unable to read gif file, got error ${err}`);
        return null;
      }
    }
    imgObj.onload = async () => {
      if (imgObj.src === "")
        return;

      const videoDuration = getGifDuration(await file.arrayBuffer());
      // cache the image width and height before cleanup
      const imageWidth = imgObj.width, imageHeight = imgObj.height;
      // Cleanup the gif processing stuffs
      imgObj.src = "";
      URL.revokeObjectURL(gifImgURL);
      if (videoDuration === null) {
        pushToast(`${file.name} duration could not be processed`, false);
        deleteFileOnError();
      } else if (deleteFileIfLengthOver(videoDuration, MAX_GIF_LENGTH)) {
        return;
      } else {
        setFileData(file.name, { content: response.data, type: VIDEO_DATA_TYPE, height: imageHeight, width: imageWidth, duration: videoDuration });
        hasFileLimit = true;
      }
    };
    // Force the file to load.
    imgObj.src = gifImgURL;
  } else {
    setFileData(file.name, {content: response.data, type: IMAGE_DATA_TYPE});
  }

  // Make the buttons pressable
  file.previewElement.querySelectorAll("button").forEach(el => setElementDisabled(el, false));

  try {
    // attempt to write the file size value
    const uploadedFileSize = fileDropzone.filesize(response.fileSize);
    const fileSizeElement = file.previewElement.querySelector(".dz-size");
    const detailsArea = file.previewElement.querySelector(".dz-details");
    fileSizeElement.firstChild.innerHTML = uploadedFileSize;
    // and the quality compression as well
    const fileQualityLevel = Dropzone.createElement(`<div class="dz-size"><span>Quality: ${response.qualityLevel || 100}%</span></div>`);
    detailsArea.insertBefore(fileQualityLevel, fileSizeElement);
    // add a tooltip to the filename field
    file.previewElement.querySelector(".dz-filename").setAttribute("title", file.name);
    // thumbnail swap in
    if (fileIsVideo) {
      this.emit('thumbnail', file, '/thumbs/video.png');
    } else if (uploadedFileSize > FILE_DROP_MAX_THUMB_SIZE) {
      if (fileIsImage) {
        this.emit('thumbnail', file, '/thumbs/image.png');
      } else if (fileIsGif) {
        this.emit('thumbnail', file, '/thumbs/gif.png');
      }
    } else if (fileIsImage) {
      // due to a bug in dropzone (not a surprise),
      // thumbnails will process even if the server rejects the file
      // so we manually toggle thumbnail creation here.
      this.options.createImageThumbnails = true;
      this._enqueueThumbnail(file);
      this.options.createImageThumbnails = false;
    }
  } catch (err) {
    console.error(err);
  }

  addOnUnloadBlocker();
});

fileDropzone.on("error", function(file, msg) {
  if (msg.error !== undefined || msg !== "max files") {
    pushToast(translateErrorObject(msg, msg.error || "Upload Error Occurred", `Error: failed to upload ${file.name}`), false);
  }

  // file failed to upload, so drop the value here too
  --waitingFiles;
  fileDropzone.removeFile(file);
  if (fileData.length == 0) {
    setElementVisible(sectionLinkAttach, true);
    toggleUploadGuidelines(true);
  }
});

fileDropzone.on("uploadprogress", function(file, progress, bytesSent) {
  const progressObject = file.previewElement.querySelector(".dz-upload");
  progressObject.innerHTML = `${progress.toFixed(2)}%`;
  if ((progress === 100 || bytesSent == file.size) && progressObject) {
    progressObject.innerHTML = "Processing...please wait. This may take a bit!";
  }
});

fileDropzone.on("sending", function(file, xhr, _formData) {
  xhr.setRequestHeader("Uploaded-Name", file.name);
  xhr.setRequestHeader("Uploaded-Size", file.size);
});

fileDropzone.on("maxfilesexceeded", () => {
  pushToast("The maximum amount of files for this post has been reached!", false);
});

// Handle form submission
postForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  // prevent submissions if we're currently uploading files.
  if (waitingFiles > 0) {
    pushToast("Files are currently pending upload, please wait...", false);
    return;
  }
  showPostProgress(true);
  const contentVal = content.value;
  const postNow = postNowCheckbox.checked;
  const scheduledDateVal = scheduledDate.value;
  const isThreadPost = threadField.hasAttribute("rootpost") && threadField.hasAttribute("parentpost");
  // Handle conversion of date time to make sure that it is correct.
  let dateTime;
  try {
    dateTime = isThreadPost || postNow ? new Date().toISOString() :
      new Date(scheduledDateVal).toISOString();
  } catch(dateEx) {
    console.error(`date transform threw error: ${dateEx}`);
    pushToast("Invalid date", false);
    showPostProgress(false);
    return;
  }

  // if it is, then go about getting all the data for the form
  try {
    const postObject = {
      content: contentVal,
      scheduledDate: dateTime,
      makePostNow: postNow,
      repostData: undefined,
      rootPost: undefined,
      parentPost: undefined,
      tags: tagInput.getTags() ?? []
    };

    // Add repost data if we should be making reposts
    if (repostCheckbox.checked) {
      const repostValues = repostCheckbox.parentElement.querySelectorAll("select");
      postObject.repostData = {
        hours: repostValues[0].value,
        times: repostValues[1].value
      };
    }

    // Add thread data if it exists
    if (isThreadPost) {
      postObject.parentPost = threadField.getAttribute("parentpost");
      postObject.rootPost = threadField.getAttribute("rootpost");
      // make sure to remove any invalid combinations
      postObject.makePostNow = false;
      postObject.repostData = undefined;
    }

    const hasFiles = fileData.size > 0;
    const linkCardURL = document.getElementById('urlCard').value;
    const recordURL = recordUrlBox.value;
    const hasWebEmbed = linkCardURL.length > 0;
    const hasRecord = recordURL.length > 0;
    if (hasFiles || hasWebEmbed) {
      postObject.embeds = [];
      if (hasFiles) {
        fileData.forEach((value, _key) => {
          postObject.embeds.push(value)
        });
      } else {
        // Attempt to fetch the web information
        const webDataObj = {
          uri: linkCardURL,
          type: WEBLINK_DATA_TYPE
        };
        // Going to rondezoop this from bsky as I don't want to write my own tbh
        const extractResponse = await fetch(`https://cardyb.bsky.app/v1/extract?url=${encodeURIComponent(linkCardURL)}`);
        if (extractResponse.ok) {
          const extractData = await extractResponse.json();
          if (extractData.error === "") {
            webDataObj.description = extractData.description;
            webDataObj.title = extractData.title;
            webDataObj.content = extractData.image;
            if (has(extractData, "view.external.associatedRefs"))
              webDataObj.associatedRefs = extractData.view.external.associatedRefs;
          } else {
            console.error(extractData.error);
            pushToast("An error occurred with the URL card, please correct.", false);
            showPostProgress(false);
            return;
          }
        } else {
          pushToast("Unable to fetch URL card embed information...", false);
          showPostProgress(false);
          return;
        }
        postObject.embeds.push(webDataObj);
      }
      postObject.contentLabel = document.getElementById("contentLabels").value;
    }
    // if we have post records, like a quote post or something
    if (hasRecord) {
      if (postObject.embeds === undefined)
        postObject.embeds = [];

      const recordObj = {
        content: recordURL,
        type: RECORD_DATA_TYPE
      }
      postObject.embeds.push(recordObj);
    }

    const payload = JSON.stringify(postObject);
    const response = await fetch('/post/create', {
      method: 'POST',
      headers: {'Content-Type': 'application/json' },
      body: payload
    });
    const data = await response.json();

    if (response.ok) {
      pushToast(data.msg, true);
      document.dispatchEvent(new Event("resetPost"));
      setTimeout(scrollContentTop, 400);
      refreshPosts();
      if (data.id) {
        // TODO: this really should wait for refreshPosts to end
        setTimeout(function(){scrollToPost(data.id)}, 1600);
      }
    } else {
      // For postnow, we try again, immediate failures still add to the DB
      if (response.status === 406 && postNow) {
        document.dispatchEvent(new Event("resetPost"));
        setTimeout(scrollContentTop, 400);
        htmx.trigger("body", "accountViolations");
        refreshPosts();
      }
      pushToast(translateErrorObject(data, data.error?.message || data.error || data.msg || "An Error Occurred"), false);
    }
  } catch (err) {
    console.log(err);
    pushToast("An unknown error occurred", false);
  }
  showPostProgress(false);
});

function showPostProgress(shouldShow) {
  const el = document.getElementById("makingPostRequest");
  el.setAttribute("aria-busy", shouldShow);
  setElementDisabled(el, shouldShow);
  setElementDisabled(postForm, shouldShow);
  setElementDisabled(cancelThreadBtn, shouldShow);
  // prevent uploads while we're trying to post
  isPosting = shouldShow;
  // Hide all the dropzone modifier buttons
  document.querySelectorAll(".file-item-group button").forEach((itm) => {
    setElementDisabled(itm, shouldShow);
  });
  if (shouldShow) {
    el.textContent = "Making Post...";
  } else {
    el.textContent = "Schedule Post";
  }
}

function showContentLabeler(shouldShow) {
  const contentLabelSelector = document.getElementById("content-label-selector");
  const contentLabelSelect = document.getElementById("contentLabels");
  const urlEmbedBox = document.getElementById('urlCard');

  if (!shouldShow && (fileData.length > 0 || urlEmbedBox.value.length > 0))
    return;

  setElementVisible(contentLabelSelector, shouldShow);
  setElementRequired(contentLabelSelect, shouldShow);
  if (!shouldShow)
    contentLabelSelect.value = "";
}

function toggleUploadGuidelines(shouldShow) {
  const el = document.querySelector(".uploadGuidelines");
  if (el) {
    if (shouldShow)
      el.setAttribute("open", true);
    else
      el.removeAttribute("open");
  }
}

// HTMX will call these
document.addEventListener("editPost", function(event) {
  const postid = event.detail.value;
  const editField = document.getElementById(`edit-${postid}`);
  const editForm = document.getElementById(`editPost-${postid}`);
  const cancelButton = editForm.querySelector(".cancelEditButton");
  const editTagList = editForm.querySelector(".editPostTagList");
  const editTagInput = editForm.querySelector(".editPostTagInput");
  const editTagHidden = editForm.querySelector(".editPostTagHidden");

  addCounter(`edit-${postid}`, `editCount-${postid}`, MAX_LENGTH);
  tributeToElement(editField);

  const cancelEditField = (ev) => {
    if (ev.key === "Escape") {
      ev.preventDefault();
      cancelButton.click();
    }
  };

  editField.addEventListener("tribute-active-true", () => {
    editField.removeEventListener("keydown", cancelEditField);
  });
  editField.addEventListener("tribute-active-false", () => {
    editField.addEventListener("keydown", cancelEditField);
  });

  editField.addEventListener("keydown", cancelEditField);
  editForm.querySelectorAll(".editPostAlt").forEach((altEl) => {
    addClickKeyboardListener(altEl, () => {
      openPostAltEditor(encodeURIComponent(altEl.getAttribute("data-file")) || "");
    });
  });

  addKeyboardListener(cancelButton, () => cancelButton.click());

  // Tag editing
  if (editTagList && editTagInput && editTagHidden) {
    buildTagEditor(editTagInput, editTagList, editTagHidden);
  }

  editField.selectionStart = editField.value.length;
  editField.focus();
});

document.addEventListener("replyThreadCreate", function(ev) {
  const postDOM = ev.detail.target;
  // check attributes
  if (!postDOM.hasAttribute("data-root")) {
    pushToast("Invalid operation occurred", false);
    return;
  }

  // focus the main tab immediately
  if (contentTabs !== null)
    contentTabs.switchTab("dashtabs", 0);

  // Check to see if we're already threading (I forget how reliable this check is)
  const rootID = postDOM.getAttribute("data-root");
  if (threadField.hasAttribute("rootpost")) {
    const currentEdit = threadField.getAttribute("rootpost");
    if (rootID != currentEdit)
      pushToast("You are already threading a post, please cancel/submit it before continuing", false);
    return;
  }

  // reset us (this is really reliable)
  document.dispatchEvent(new Event("resetPost"));

  // get set up go
  content.addEventListener("keydown", cancelThreadingKeyboard);
  content.focus();
  threadField.setAttribute("rootpost", rootID);
  const parentID = postDOM.hasAttribute("data-item") ? postDOM.getAttribute("data-item") : rootID;
  threadField.setAttribute("parentpost", parentID);
  const postHighlight = getPostListElement(parentID);
  if (postHighlight) {
    postHighlight.classList.add("highlight");
  }

  setElementVisible(cancelThreadBtn.parentElement, true);
  setElementVisible(sectionRetweet, false);
  setElementVisible(sectionSchedule, false);

  postFormTitle.innerText = "Schedule New Thread Reply";
  scrollContentTop();
});

document.addEventListener("resetIfThreading", () => {
  if (!cancelThreadBtn.parentElement.classList.contains("hidden"))
    document.dispatchEvent(new Event("resetPost"));
});

function cancelThreadingKeyboard(ev) {
  if (ev.key === "Escape") {
    ev.preventDefault();
    document.dispatchEvent(new Event("resetPost"));
  }
}
