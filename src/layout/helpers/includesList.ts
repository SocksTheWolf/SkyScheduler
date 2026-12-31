// This is a separate file to help create includes lists
import { ScriptInclusionLevel } from "../../enums";
import { mainScriptStr } from "../../statics/appScripts";
import {
  dashboardStyleStr, dependModsStyleStr,
  mainStyleStr
} from "../../statics/appStyles";
import { constScriptStr } from "../../statics/constScript";
import type { PreloadRules } from "../../types";

// Basic scripts, no interactivity
const defaultPreloads: PreloadRules[] = [
  { type: "style", href: "/dep/pico.min.css" },
  { type: "script", href: constScriptStr },
  { type: "style", href: mainStyleStr },
];

// Interactivity scripts
const appDefaultPreloads: PreloadRules[] = [
  { type: "style", href: "/dep/toastify.min.css" },
  { type: "script", href: "/dep/htmx.min.js" },
  { type: "script", href: "/dep/toastify.js" },
  ...defaultPreloads,
  { type: "script", href: mainScriptStr },
];

// Application scripts
const dashboardDefaultPreloads: PreloadRules[] = [
  ...appDefaultPreloads,
  { href: dashboardStyleStr, type: "style" },
  { href: "/dep/countable.min.js", type: "script" },
  { href: "/dep/form-json.min.js", type: "script" },
  { href: "/dep/modal.min.js", type: "script" },
  { href: "/dep/tabs.min.js", type: "script" },
  { href: "/dep/has.min.js", type: "script" },
  { type: "script", href: "/dep/dropzone.min.js" },
  { type: "style", href: "/dep/dropzone.min.css" },
  { type: "style", href: "/dep/event-calendar.min.css"},
  { type: "style", href: "/dep/tribute.min.css" },
  { type: "script", href: "/dep/tribute.min.js" },
  { type: "script", href: "/dep/event-calendar.min.js" },
  { type: "style", href: "/dep/input2tags.min.css" },
  { type: "script", href: "/dep/input2tags.min.js" },
  { type: "style", href: dependModsStyleStr },
];

export function getScriptsForInteractivity(interactiveLevel?: ScriptInclusionLevel): PreloadRules[] {
  switch (interactiveLevel) {
    case ScriptInclusionLevel.NonInteractive:
      return defaultPreloads;
    default:
    case ScriptInclusionLevel.Interactive:
      return appDefaultPreloads;
    case ScriptInclusionLevel.DashboardApp:
      return dashboardDefaultPreloads;
  }
}
