/**
 * Parse Tavus embed `tavus:protocol-message` detail into visitor speech only.
 * @see https://docs.tavus.io/sections/deployments/host-communication
 */

type TavusUtteranceProperties = {
  role?: string;
  speech?: string;
  final?: boolean;
  is_interrupted?: boolean;
};

type TavusProtocolDetail = {
  kind?: string;
  event_type?: string;
  properties?: TavusUtteranceProperties;
};

function isUserRole(role: string | undefined): boolean {
  const r = (role ?? "").toLowerCase();
  return r === "user";
}

/** Returns finalized visitor speech from a protocol event, or null if not applicable. */
export function extractTavusVisitorSpeech(detail: unknown): string | null {
  if (!detail || typeof detail !== "object") return null;
  const d = detail as TavusProtocolDetail;
  const props = d.properties;
  if (!props || typeof props.speech !== "string") return null;
  if (!isUserRole(props.role)) return null;

  const eventType = d.event_type ?? "";
  const kind = d.kind ?? "";

  const isStreaming =
    eventType === "conversation.utterance.streaming" ||
    kind === "utterance.streaming";
  const isFinalUtterance =
    eventType === "conversation.utterance" || kind === "utterance";

  if (isStreaming) {
    if (props.final !== true && props.is_interrupted !== true) return null;
  } else if (!isFinalUtterance) {
    return null;
  } else if (typeof props.final === "boolean" && props.final === false) {
    return null;
  }

  const text = props.speech.trim();
  return text.length > 0 ? text : null;
}