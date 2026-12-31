function buildTagEditor(el, listEl=null, hidden=undefined) {
  const tagHelper = new Input2Tags(el, {
    targetEl: listEl,
    allowDragging: false,
    maxTags: MAX_POST_TAGS,
    onAdd: (newTag) => {
      const trimmedStr = String(newTag).trim().replace(/[#|\W\s]/g, "");
      if (trimmedStr.length > MAX_TAG_LENGTH) {
        return false;
      }
      return trimmedStr;
    },
    onChange: (tags) => {
      if (tags === null || tags === undefined) {
        return;
      }

      if (hidden !== undefined) {
        hidden.innerHTML = '';
        for (const tag of tags) {
          const newInput = document.createElement("input");
          newInput.setAttribute("type", "hidden");
          newInput.setAttribute("name", "tags[]");
          newInput.setAttribute("value", encodeURIComponent(tag));
          hidden.appendChild(newInput);
        }
      }
    }
  });
  el.addEventListener("detach", () => {
    tagHelper.destroy();
  });
  return tagHelper;
}

function detachTagEditor(el) {
  el.dispatchEvent(new Event("detach"));
}