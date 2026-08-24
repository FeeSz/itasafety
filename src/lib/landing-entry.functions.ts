import { createServerFn } from "@tanstack/react-start";
import { getCookie, setCookie } from "@tanstack/react-start/server";

const LANDING_VISIT_COOKIE = "itasafety_landing_seen_v1";
const LANDING_VISIT_COOKIE_VALUE = "1";
const LANDING_VISIT_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

export const resolveLandingEntry = createServerFn({ method: "GET" }).handler(() => {
  const hasSeenLanding = getCookie(LANDING_VISIT_COOKIE) === LANDING_VISIT_COOKIE_VALUE;

  if (!hasSeenLanding) {
    setCookie(LANDING_VISIT_COOKIE, LANDING_VISIT_COOKIE_VALUE, {
      path: "/",
      maxAge: LANDING_VISIT_MAX_AGE_SECONDS,
      httpOnly: true,
      sameSite: "lax",
      secure: import.meta.env.PROD,
    });
  }

  return { hasSeenLanding };
});
