import { ScriptInclusionLevel } from "../enums";
import FooterCopyright from "../layout/helpers/footer";
import NavTags from "../layout/helpers/navTags";
import { BaseLayout } from "../layout/main";
import type { BaseElementProps } from "../types";


export default function SentMail(props: BaseElementProps) {
  const { ctx } = props;

  if (ctx === undefined)
    return (<b class="btn-error">Failed: Server Error</b>);

  return (<BaseLayout title="Mail Sent" interactivity={ScriptInclusionLevel.NonInteractive}
    nonce={ctx.get("secureHeadersNonce")} noIndex={true} mainClass="homepage">
    <NavTags />
      <section class="container">
        <article>
        <header><h3>Mail Sent</h3></header>
        <center>
          <p>Thank you for sending us a message, we'll be in touch shortly!</p>
          <br />
          <a href="/" class="secondary">Go Home</a>
        </center>
        <footer>
          <FooterCopyright inNewWindow={false} showHomepage={true} />
        </footer>
        </article>
      </section>
  </BaseLayout>);
}