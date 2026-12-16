export function isResearchEnabled(): boolean {
  const v = process.env.RESEARCH_ENABLED?.trim().toLowerCase();
  if (v === "0" || v === "false" || v === "off") return false;
  return true;
}

export function isPersonalizationEnabled(): boolean {
  const v = process.env.PERSONALIZATION_ENABLED?.trim().toLowerCase();
  if (v === "0" || v === "false" || v === "off") return false;
  return true;
}