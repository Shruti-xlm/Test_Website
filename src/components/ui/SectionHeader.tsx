export function SectionHeader({
  eyebrow,
  title,
  subtitle,
  align = "center",
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  align?: "center" | "left";
}) {
  const alignClass = align === "center" ? "text-center mx-auto" : "text-left";

  return (
    <header className={`mb-12 max-w-3xl space-y-4 ${alignClass}`}>
      {eyebrow && <p className="xlm-eyebrow">{eyebrow}</p>}
      <h2 className="xlm-heading-lg">{title}</h2>
      {subtitle && <p className="xlm-lead text-base sm:text-lg">{subtitle}</p>}
    </header>
  );
}