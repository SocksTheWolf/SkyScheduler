import type { AllContext, BaseElementProps, PreloadRules } from "../../types";
import { useCFTurnstile } from "../../utils/helpers";

export function TurnstileCaptchaPreloads(ctx: AllContext): PreloadRules[] | undefined {
  if (useCFTurnstile(ctx)) {
    return [{ type: "script", href: "https://challenges.cloudflare.com/turnstile/v0/api.js" }];
  }
  return undefined;
}

interface TurnstileCaptchaProps extends BaseElementProps {
  siteKey?: string;
}

export function TurnstileCaptcha(props: TurnstileCaptchaProps) {
  const key = props.siteKey ?? props.ctx!.env.TURNSTILE_PUBLIC_KEY;
  return (<>
    {useCFTurnstile(props.ctx) ? (
      <label>
        <script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer nonce={props.ctx!.get("secureHeadersNonce")}></script>
        Captcha
        <div class="cf-turnstile" data-theme="dark" data-sitekey={key}></div>
      </label>
    ) : ''}
  </>);
}