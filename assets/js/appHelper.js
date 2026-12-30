/* Functions & vars that are mostly used on the dashboard application side of things */
var contentTabs = null;
var refreshTimer;
function getPostListElement(itemID) {
  return document.getElementById(`post-${itemID}`);
}

function formatDate(date, forRepost=false) {
  const useDate = (date instanceof Date) ? date : new Date(date);
  let dateSettings = {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
  };
  const settingsCheck = forRepost ? REPOSTING_TIME_INTERVAL : POSTING_TIME_INTERVAL;
  if (settingsCheck != 60)
    dateSettings.minute = "numeric";
  return useDate.toLocaleString(undefined, dateSettings);
}

function updateAllTimes() {
  document.querySelectorAll(".timestamp").forEach(el => {
    if (el.hasAttribute("corrected"))
      return;

    const isRepost = el.hasAttribute("repost");
    const timestampDate = new Date(el.innerText);
    el.setAttribute("data-originaltime", timestampDate.toISOString());
    const convertTime = convertTimeValueLocally(timestampDate, isRepost);
    if (convertTime !== null)
      el.setAttribute("data-convertedtime", convertTime);
    el.textContent = formatDate(timestampDate, isRepost);
    el.setAttribute("corrected", true);
  });
  document.querySelectorAll(".repostTimesLeft").forEach(el => {
    if (el.hasAttribute("data-tooltip"))
      return;

    if (el.firstElementChild.className == "repostInfoData") {
      const repostInformation = el.firstElementChild.innerText;
      if (repostInformation.length > 0)
        el.setAttribute("data-tooltip", repostInformation);
    }
  });

  const currentTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  document.querySelectorAll(".timeZoneName").forEach(el => {
    if (el.hasAttribute("set"))
      return;

    el.innerText = currentTimeZone;
    el.setAttribute("set", "true");
  })
}

function refreshPostTimer() {
  console.log("ready to set post timer now");
  clearTimeout(refreshTimer);
  // Call refresh posts every hour
  refreshTimer = setInterval(refreshPosts, 3600000);
  // refresh the post once
  refreshPosts();
}

function setPostTimerForNearestHour() {
  clearTimeout(refreshTimer);
  // set up timer to update the post list
  const timeUntilNextHour = 3600000 - new Date().getTime() % 3600000;
  console.log(`Will run refresh timer in ${timeUntilNextHour}ms`);
  refreshTimer = setTimeout(refreshPostTimer, timeUntilNextHour);
}

function refreshPosts() {
  if (htmx)
    htmx.trigger("body", "refreshPosts");
}

function scrollTop() {
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function scrollToObject(el) {
  if (el) {
    el.scroll({top:0, behavior:'smooth'});
    const tabInvalidate = el.querySelector(".invalidateTab");
    if (tabInvalidate) {
      tabInvalidate.focus();
      tabInvalidate.blur();
    }
  }
}

function scrollToPost(id) {
  const postElement = getPostListElement(id);
  if (postElement) {
    postElement.scrollIntoView({behavior: "smooth", container: "nearest", block: "nearest", inline: "start" });
  }
}

function scrollContentTop() {
  document.getElementById("appView").scrollIntoView();
}

document.addEventListener("scrollContentTop", function() {
  scrollContentTop();
});

document.addEventListener("scrollTop", function() {
  scrollTop();
});

document.addEventListener("scrollListTop", function() {
  scrollToObject(document.getElementById("posts"));
});

document.addEventListener("noPostsReloadWatch", function() {
  sidebarButtonListener(".noPostsReloadBtn", "refreshPostsProxy");
});

// a simple function to get around adding click registers on the refresh button
document.addEventListener("refreshPostsProxy", function() {
  refreshPosts();
})

document.addEventListener("scrollListToPost", function(ev) {
  scrollToPost(ev.detail);
});

document.addEventListener("postDeletedType", function(ev) {
  let typeStr;
  switch (ev.detail.value) {
    default:
    case 0:
      typeStr = "Post";
    break;
    case 1:
      typeStr = "Repost";
    break;
    case 2:
      typeStr = "Thread";
    break;
  }
  pushToast(`${typeStr} deleted`, true);
});

document.addEventListener("postFailedDelete", function() {
  pushToast("Post failed to delete, try again", false);
});

function sidebarButtonListener(className, eventName) {
  document.querySelectorAll(`${className}[listen=false]`).forEach(el => {
    addClickKeyboardListener(el, () => {
      const buttonEvent = new CustomEvent(eventName, {
        detail: {
          target: el.parentElement
      }});
      document.dispatchEvent(buttonEvent);
    });
    el.setAttribute("listen", true);
  });
}

document.addEventListener("updateTimestamps", function() {
  updateAllTimes();
});

document.addEventListener("sidebarButtons", function() {
  sidebarButtonListener(".addThreadPost", "replyThreadCreate");
  sidebarButtonListener(".addRepostsButton", "addNewRepost");
});

document.addEventListener("showRepostPopover", function() {
  const popover = document.getElementById("repostDataPopover");

  // controls to close the popover
  addClickKeyboardListener(document.getElementById("click-close"), function() {
    popover.hidePopover();
  });

  // add confirmation notices to all reposts
  document.querySelectorAll(".repost-editor-item").forEach((el) => {
    if (!el.lastElementChild.hasAttribute("hx-confirm")) {
      const cleanedTimestamp = el.firstElementChild.innerText;
      el.lastElementChild.setAttribute("hx-confirm",
        `Are you sure you want to delete the repost series at ${cleanedTimestamp}?`);
    }
  });

  // force open the popover
  popover.showPopover();

  // Clean up the popover when it goes away (add event listener after open)
  popover.addEventListener("beforetoggle", function(ev) {
    ev.preventDefault();
    // Force get rid of all of these holders
    document.querySelectorAll("#repostDataPopoverHolder").forEach((el) => {
      document.body.removeChild(el);
    });
  });
});

document.addEventListener("repostScheduleDeleted", function() {
  pushToast("Schedule deleted", true);
});

document.addEventListener("postMissing", function() {
  pushToast("Error: Post is missing, already been posted or has been deleted", false);
});

document.addEventListener("postUpdatedNotice", function() {
  pushToast("Post updated successfully!", true);
})

document.addEventListener("accountUpdated", function() {
  closeModal(document.getElementById("changeInfo"));
  document.getElementById("settingsData").reset();
  pushToast("Settings Updated!", true);
});

function addCounter(textField, counter, maxLength) {
  const textEl = document.getElementById(textField);
  const counterEl = document.getElementById(counter);
  if (counterEl) {
    // escape out of adding a counter more than once
    if (counterEl.hasAttribute("counting"))
      return;

    const handleCount = (counter) => {
      counterEl.innerHTML = `${counter.all}/${maxLength}`;
      // Show red color if the text field is too long, this will not be super accurate on items containing links, but w/e
      if (counter.all > maxLength) {
        counterEl.classList.add('tooLong');
      } else {
        counterEl.classList.remove('tooLong');
      }
    };

    Countable.on(textEl, handleCount);
    counterEl.setAttribute("counting", true);
    counterEl.addEventListener("reset", () => {
      counterEl.innerHTML = `0/${maxLength}`;
      counterEl.classList.remove('tooLong');
    });
    counterEl.addEventListener("recount", () => {
      Countable.count(textEl, handleCount);
    });
  }
}

function recountCounter(counter) {
  const counterEl = document.getElementById(counter);
  counterEl.dispatchEvent(new Event("recount"));
}

function resetCounter(counter) {
  const counterEl = document.getElementById(counter);
  counterEl.dispatchEvent(new Event("reset"));
}

function setElementRequired(el, required) {
  if (required)
    el.setAttribute("required", true);
  else
    el.removeAttribute("required");
}

function isElementVisible(el) {
  return !el.classList.contains("hidden");
}

function setElementVisible(el, shouldShow) {
  if (shouldShow)
    el.classList.remove("hidden");
  else
    el.classList.add("hidden");
}

function setElementDisabled(el, disabled) {
  if (disabled)
    el.setAttribute("disabled", true);
  else
    el.removeAttribute("disabled");
}

function localTimeChange(date, forRepost=false) {
  // if the date is invalid do not process the date.
  if (!(date instanceof Date) || isNaN(date)) {
    return null;
  }

  let curMinutes = 0;
  const settingsCheck = forRepost ? REPOSTING_TIME_INTERVAL : POSTING_TIME_INTERVAL;
  if (settingsCheck != 60) {
    // This will get us the nearest value to whatever the setting is
    curMinutes = Math.floor(date.getMinutes() / settingsCheck) * settingsCheck;
  }

  date.setMinutes(curMinutes - date.getTimezoneOffset());
  // remove ms and timezone, we already accounted for it
  return date.toISOString().slice(0,16);
}

function convertTimeValueLocally(number, forRepost=false) {
  // this is a destructive operation,
  // so we'll take whatever the input is and make a new object
  return localTimeChange(new Date(number), forRepost);
}

function getNextAvailPostingTime(forRepost=false) {
  const curDate = new Date();
  // set current time to value of now + 1 hour
  const settingsCheck = forRepost ? REPOSTING_TIME_INTERVAL : POSTING_TIME_INTERVAL;
  if (settingsCheck == 60)
    curDate.setHours(curDate.getHours() + 1);
  else
    curDate.setMinutes(curDate.getMinutes() + settingsCheck);
  return localTimeChange(curDate, forRepost);
}

function setNextAvailMinPostingTime(el, forRepost=false) {
  const nextTime = getNextAvailPostingTime(forRepost);
  if (nextTime !== null)
    el.setAttribute("min", nextTime);
}

function setSelectDisable(nodeBase, disable) {
  nodeBase.querySelectorAll("select:not(#contentLabels)").forEach(
    (el) => setElementDisabled(el, disable));
}

function setTimeIntervalModifier(controlElement, classFilters, override=undefined) {
  const keys = ["Enter", " "];
  const timeOptions = document.getElementById(controlElement);
  if (timeOptions) {
    addClickKeyboardListener(timeOptions, (e) => {
      const enable = e.target.checked;
      document.querySelectorAll(`${classFilters.map(itm => `.repostScheduleSimple ${itm}`).join(",")}`).forEach((el) => {
        if (override !== undefined) {
          override(e.target, el);
          return;
        }
        if (enable)
          el.classList.add("hidden");
        else
          el.classList.remove("hidden");
      });
    }, keys, false);
  }
}

function setupDashboard() {
  const keys = ["Enter", " "];
  document.querySelectorAll(".autoRepostBox").forEach(el => {
    addClickKeyboardListener(el, (e) => {
      setSelectDisable(e.target.parentElement, !e.target.checked);
    }, keys, false);
    if (el.getAttribute("startchecked") == "true") {
      setSelectDisable(el.parentElement, false);
    }
  });

  // Mobile scroll button functionality
  const scrollBtn = document.querySelector(".scrollBtn");
  if (scrollBtn != null) {
    addClickKeyboardListener(scrollBtn, (e) => {
      scrollContentTop();
    });
  }

  // time filterer
  setTimeIntervalModifier("filterNoneOptions", ["*"], (target, el) => {
    if (target.checked)
      el.classList.remove("hidden");
  });
  setTimeIntervalModifier("filterHourAndHalfOptions", [".subhalfhour"]);
  setTimeIntervalModifier("filterHourOptions", [".halfhour", ".subhalfhour"]);

  // find the post time scheduler object
  document.querySelectorAll(".scheduledDateBlock").forEach(el => {
    const dateScheduler = el.querySelector(".timeSelector");
    const scheduledPostNowBox = el.querySelector(".postNow");

    // rounddown minutes
    dateScheduler.addEventListener('change', () => {
      const adjustedTimeValue = convertTimeValueLocally(dateScheduler.value, el.hasAttribute("isRepost"));
      if (adjustedTimeValue !== null)
        dateScheduler.value = adjustedTimeValue;
    });

    // push a minimum date to make it easier (less chance of typing 2025 by accident)
    setNextAvailMinPostingTime(dateScheduler);

    if (scheduledPostNowBox) {
      addClickKeyboardListener(scheduledPostNowBox, () => {
        const isChecked = scheduledPostNowBox.checked;
        setElementRequired(dateScheduler, !isChecked);
        setElementVisible(dateScheduler, !isChecked);
        setElementVisible(dateScheduler.nextElementSibling, !isChecked);
      }, keys, false);
    }
  });

  // look for the url card box and setup listeners
  const urlCardBox = document.getElementById('urlCard');
  if (urlCardBox) {
    urlCardBox.addEventListener("paste", () => {
      showContentLabeler(true);
      setElementVisible(sectionImageAttach, false);
    });

    urlCardBox.addEventListener("input", (ev) => {
      const isNotEmpty = ev.target.value.length > 0;
      showContentLabeler(isNotEmpty);
      setElementVisible(sectionImageAttach, !isNotEmpty);
    });
  } else {
    console.warn("Missing URLCard box");
  }

  // Handle character counting
  addCounter("content", "count", MAX_LENGTH);
  addCounter("altTextField", "altTextCount", MAX_ALT_LENGTH);

  // Add mentions to the main post field
  tributeToElement(content);
  // add event for the cancel thread button
  if (cancelThreadBtn) {
    addClickKeyboardListener(cancelThreadBtn, () =>
      {document.dispatchEvent(new Event("resetPost")) });
  }
  // add event for cancel future scheduled retweet
  if (cancelScheduledRepostsBtn) {
    addClickKeyboardListener(cancelScheduledRepostsBtn, () =>
      {document.dispatchEvent(new Event("resetRepost")) });
  }
  // fire the events to keep our data nice and updated
  document.dispatchEvent(new Event("updateTimestamps"));
  document.dispatchEvent(new Event("sidebarButtons"));
  // Clean all pages to defaults
  document.dispatchEvent(new Event("resetPost"));
  document.dispatchEvent(new Event("resetRepost"));
};

// go.
document.addEventListener("DOMContentLoaded", () => {
  setupDashboard();
  setPostTimerForNearestHour();

  contentTabs = new PicoTabs('[role="tablist"]');

  const URLBooster = new URLSearchParams(window.location.search);
  if (URLBooster.size > 0) {
    if (URLBooster.has("retweet")) {
      contentTabs.switchTab("dashtabs", 1);
      scrollContentTop();
    } else if (URLBooster.has("post")) {
      contentTabs.switchTab("dashtabs", 0);
      scrollContentTop();
    }
  }
});