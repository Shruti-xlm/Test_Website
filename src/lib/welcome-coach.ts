export type WelcomePhase =
  | "intro"
  | "name"
  | "email"
  | "role"
  | "interests"
  | "building"
  | "complete";

export type WelcomeFlowProgress = {
  phase: WelcomePhase;
  name: string;
  email: string;
  company: string;
  role: string;
  interestCount: number;
};

function hasText(value: string | undefined) {
  return Boolean((value ?? "").trim());
}

export function welcomeFlowCompleted(progress: WelcomeFlowProgress) {
  return {
    name: hasText(progress.name),
    email: hasText(progress.email),
    company: hasText(progress.company),
    role: Boolean(progress.role),
    interests: (progress.interestCount ?? 0) > 0,
  };
}

/** PAL-only: track visitor UI and prompt for the current step only. */
export function buildWelcomeCoachPrompt(progress: WelcomeFlowProgress): string {
  const done = welcomeFlowCompleted(progress);
  const { phase } = progress;
  const lines = [
    `Current welcome step: ${phase}.`,
    `Completed — name: ${done.name}, email: ${done.email}, company: ${done.company} (from work email), role: ${done.role}, interests: ${done.interests}.`,
    "Guide the visitor to finish ONLY the current step. Acknowledge what they just completed before asking for the next item.",
    "Do not ask them to type company name; it is resolved from work email.",
  ];

  if (phase === "name") {
    lines.push(
      "Ask for their full name. They may speak into the Tavus call mic (the site captures it), use the search-bar mic, or type. Confirm the name you heard.",
    );
  } else if (phase === "email") {
    lines.push(
      hasText(progress.name)
        ? `Thank ${(progress.name ?? "").trim()} by name, then ask for work email (bar, mic, or spoken clearly e.g. name at company dot com).`
        : "Ask for work email via bar, mic, or spoken clearly.",
    );
  } else if (phase === "role") {
    lines.push(
      hasText(progress.company)
        ? `Company ${(progress.company ?? "").trim()} was inferred from their email. They may tap a role card or say their role (quality, validation, IT, lab, manufacturing, executive).`
        : "They may tap a role card or say their role out loud.",
    );
  } else if (phase === "interests") {
    lines.push(
      "They may pick interest cards or say priorities (validation, monitoring, compliance, cost) then say done or press Build my page.",
    );
  } else if (phase === "building") {
    lines.push("Briefly say you are researching their company and personalizing the site.");
  } else if (phase === "complete") {
    return [
      "Welcome flow is finished. The personalized homepage is open; you are in the bottom-right video dock.",
      "The visitor may ask questions aloud in this Tavus call about xLM products (cIV, cIGA, cEMS, cTM, cPdM, cRPA), what is on their page, or how modules may relate to their role and company.",
      "Answer only from authorizedSiteContent and conversational_context — short, accurate, 2-4 sentences unless they ask for more detail.",
      "Do not restart onboarding or ask for name, email, role, or interests again.",
    ].join(" ");
  }

  return lines.join(" ");
}

/** Spoken aloud when the visitor reaches a new step (conversation.echo). */
export function buildVisitorStepScript(progress: WelcomeFlowProgress): string {
  const n = (progress.name ?? "").trim();
  const co = (progress.company ?? "").trim();
  switch (progress.phase) {
    case "name":
      return "Hi — I'm your xLM guide. What's your name? Say it into the call microphone, use the mic by the search bar, or type your name there.";
    case "email":
      return n
        ? `Nice to meet you, ${n}. What's your work email? Speak it with the mic or type it — for example name at company dot com.`
        : "What's your work email? Use the microphone or type it in the bar.";
    case "role":
      return co
        ? `Thanks — we matched you with ${co}. Which role is closest to yours? Say it or tap a card.`
        : "Which role is closest to yours? Say quality, validation, IT, lab, manufacturing, or executive — or tap a card.";
    case "interests":
      return "Almost done — say your priorities like validation, monitoring, or compliance, or tap the cards. Then say done or press Build my page.";
    case "building":
      return "I'm looking up your company and personalizing your homepage — one moment.";
    case "complete":
      return "";
    default:
      return "";
  }
}

/** Short copy shown on the welcome screen (never PAL / coach instructions). */
export function welcomeUserHint(phase: WelcomePhase): string | null {
  switch (phase) {
    case "name":
      return "Your name";
    case "email":
      return "Work email";
    case "role":
      return "Your role";
    case "interests":
      return "Your priorities";
    case "building":
      return "Personalizing your experience…";
    default:
      return null;
  }
}

export function welcomeInputPlaceholder(phase: WelcomePhase): string {
  switch (phase) {
    case "name":
      return "Your full name";
    case "email":
      return "you@company.com";
    default:
      return "Type here…";
  }
}