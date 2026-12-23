import { SITE_URL } from "../appInfo";
import { ScriptInclusionLevel } from "../enums";
import FooterCopyright from "../layout/helpers/footer";
import NavTags from "../layout/helpers/navTags";
import { TurnstileCaptcha, TurnstileCaptchaPreloads } from "../layout/helpers/turnstile";
import { BaseLayout } from "../layout/main";
import type { BaseElementProps } from "../types";


export default function Contact(props: BaseElementProps) {
  const { ctx } = props;

  if (ctx === undefined)
    return (<b class="btn-error">Failed: Server Error</b>);

  return (<BaseLayout title="Contact" interactivity={ScriptInclusionLevel.NonInteractive}
    nonce={ctx.get("secureHeadersNonce")} preloads={TurnstileCaptchaPreloads(ctx)} mainClass="homepage">
      <NavTags />
        <section class="container">
          <article>
          <header><h3>Contact</h3></header>
          <center>
            <p>Use this form to report a bug, send suggestions or general feedback!
            <br />All fields are required</p>
            <small><b>NOTE</b>: DO NOT SEND ANY PASSWORDS/ACCOUNT DATA VIA THIS FORM, <u>AT ALL</u></small>
          </center>
          <form class="contact-form" action={`${SITE_URL}/sendmail`} method="post">
            <input type="hidden" name="to" value="64911f83-04b3-430a-906f-cf12ba2734d1" />
            <div class="form-group-container">
            <p>
              <label for="name" class="form-label">Name</label>
              <input id="name" name="name" class="form-input" placeholder="Your name" type="text" required maxlength={100} />
              <label for="email" class="form-label">Email</label>
              <input id="email" name="from" class="form-input" placeholder="Your email" type="email" required />
            </p>
            <div class="form-group">
              <label for="subject" class="form-label">Subject</label>
              <input id="subject" name="subject" placeholder="Subject line" class="form-input" maxlength={150} type="text" required />
            </div>
            <div class="form-group">
              <label for="message" class="form-label">Message</label>
              <textarea class="form-textarea" rows={5} id="message" name="message" minlength={20} maxlength={5000}
                placeholder="Your message" required></textarea>
            </div>
            <small class="form-group">
              <div>
                <input id="sendcopy" class="form-check" name="sendcopy" type="checkbox" />
                <label for="sendcopy" class="form-label">Send a copy to yourself?</label>
              </div>
            </small>
            <br />
            <TurnstileCaptcha ctx={ctx} siteKey="0x4AAAAAAFY-enVjus-sbL2c" />
            <input type="hidden" name="dest" value={`${SITE_URL}/sent`} />
            <input type="submit" value="Send message" />
          </div>
          </form>
          <footer>
            <FooterCopyright />
          </footer>
          </article>
        </section>
    </BaseLayout>
  );
};