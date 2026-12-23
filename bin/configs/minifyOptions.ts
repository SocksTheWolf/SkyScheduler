export const jsMinifyOptions = {
  sourceMap: false,
  mangle: {
    toplevel: true,
    reserved: [
      "pushToast",
      "addKeyboardListener",
      "addClickKeyboardListener",
      "easySetup",
      "addUsernameFieldWatchers",
      "translateErrorObject",
      "openAltText",
      "openPostAltEditor",
      "updateUsername",
      "calendarSchedule",
      "calendarDateFormatter",
      "getRandomHSLColor"
    ]
  }
};

export const cssMinifyOptions = {
  minify: true,
  sourceMap: false
};