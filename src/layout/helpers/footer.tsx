import { APP_NAME, PROJECT_AUTHOR, PROJECT_AUTHOR_SITE, USES_CONTACT_PAGE } from "../../appInfo";
import { CURRENT_SCRIPT_VERSION } from "../../statics/appScripts";
import { CONST_SCRIPT_VERSION } from "../../statics/constScript";
import type { BaseElementProps } from "../../types";
import { LoadFundingProgress } from "./fundProgress";
import { TipLink } from "./tipLink";

// Helper footer for various pages
interface FooterCopyrightProps extends BaseElementProps {
  inNewWindow?: boolean;
  showHomepage?: boolean;
  showProgressBar?: boolean;
  showVersion?: boolean;
  removeExcessTab?: boolean;
}

export default function FooterCopyright(props: FooterCopyrightProps) {
  const newWinData = {"target": '_blank'};
  const newWinAttr = props.inNewWindow ? newWinData : {};
  const projectURL = (<a class="secondary" tabindex={props.removeExcessTab ? -1 : 0} target="_blank" title="Project source repository"
    href="/source">{APP_NAME}</a>);
  const homepageURL = (<a class="secondary" title="Homepage" href="/">{APP_NAME}</a>);
  return (
    <center><small>
      {props.showProgressBar ? <LoadFundingProgress /> : null}
      {props.showHomepage ? homepageURL : projectURL} &copy; {new Date().getFullYear()}
      <span class="credits">
        <a rel="author" target="_blank" title="Project Author" tabindex={props.removeExcessTab ? -1 : 0}
          href={PROJECT_AUTHOR_SITE}>{PROJECT_AUTHOR}</a><br />
        <small>
          <TipLink removeExcessTab={props.removeExcessTab} postText=" -" />
          <a class="secondary" {...newWinAttr} href="/tos" title="Terms of Service">Terms</a> -
          <a class="secondary" {...newWinAttr} href="/privacy" title="Privacy Policy">Privacy</a> -
          <a class="secondary" {...(USES_CONTACT_PAGE ? newWinAttr : newWinData)} href="/contact" title="Contact">Contact</a>
          {props.showVersion ? <span><br /><small class="secondary">version {CURRENT_SCRIPT_VERSION} (v{CONST_SCRIPT_VERSION} definitions)</small></span> : null}
        </small>
      </span>
    </small></center>
  );
}