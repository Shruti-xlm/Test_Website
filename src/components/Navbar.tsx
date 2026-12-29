import Image from "next/image";
import Link from "next/link";
import type { SiteSettings } from "@/sanity/types";
import { urlFor } from "@/sanity/image";
import { XlmLogo } from "@/components/brand/XlmLogo";
import { ButtonLink } from "@/components/ui/Button";

export function Navbar({ settings }: { settings: SiteSettings }) {
  const logoUrl = settings.logo
    ? urlFor(settings.logo).height(44).fit("max").url()
    : null;
  const logoAlt = settings.logo?.alt ?? settings.siteName ?? "Site";

  const navItems = settings.navbar ?? [];
  const navLinks = navItems.filter((item) => !item.isButton);
  const buttonItems = navItems.filter((item) => item.isButton);
  const primaryCta =
    buttonItems.find((b) => /contact/i.test(b.label ?? "")) ??
    buttonItems.at(-1) ?? { label: "Contact Now", href: "#contact" };
  const secondaryCta =
    buttonItems.find((b) => /trial/i.test(b.label ?? "")) ??
    buttonItems.find((b) => b !== primaryCta) ?? { label: "Free Trial", href: "#contact" };

  return (
    <header
      className="fixed left-0 right-0 z-50 border-b border-white/20 bg-white/40 shadow-sm backdrop-blur-xl backdrop-saturate-125 transition-ui duration-300"
      style={{ top: "var(--ann-h)" }}
    >
      <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-3 lg:h-20">
          <Link href="#home" className="shrink-0" aria-label="Go to homepage">
            {logoUrl ? (
              <Image
                src={logoUrl}
                alt={logoAlt}
                width={160}
                height={40}
                className="h-8 w-auto sm:h-9 lg:h-10"
              />
            ) : (
              <XlmLogo />
            )}
          </Link>

          <div className="hidden items-center rounded-full border border-white/40 bg-white/50 px-2 py-1 shadow-sm backdrop-blur-md lg:flex">
            <ul className="flex items-center">
              {navLinks.map((item) => (
                <li key={`${item.href}-${item.label}`}>
                  <a
                    href={item.href}
                    className="rounded-full px-3 py-2 text-sm font-medium text-[var(--color-muted-foreground,#737373)] transition-ui hover:text-foreground"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="hidden shrink-0 items-center gap-2 lg:flex">
            {secondaryCta?.label ? (
              <ButtonLink href={secondaryCta.href ?? "#contact"} variant="secondary" size="md">
                {secondaryCta.label}
              </ButtonLink>
            ) : null}
            {primaryCta?.label ? (
              <ButtonLink href={primaryCta.href ?? "#contact"} size="md">
                {primaryCta.label}
              </ButtonLink>
            ) : (
              <ButtonLink href="#contact" size="md">
                Contact Now
              </ButtonLink>
            )}
          </div>
        </div>
      </div>

      <nav className="border-t border-ink-200/60 px-4 py-2 lg:hidden" aria-label="Primary mobile">
        <ul className="flex gap-2 overflow-x-auto pb-1">
          {navLinks.map((item) => (
            <li key={`m-${item.href}`} className="shrink-0">
              <a
                href={item.href}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-ink-700 transition-ui hover:bg-blue-50 hover:text-blue-800"
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="mt-2 flex gap-2">
          <ButtonLink
            href={secondaryCta.href ?? "#contact"}
            variant="secondary"
            size="md"
            className="h-11 flex-1"
          >
            {secondaryCta.label}
          </ButtonLink>
          <ButtonLink href={primaryCta?.href ?? "#contact"} size="md" className="h-11 flex-1">
            {primaryCta?.label ?? "Contact Now"}
          </ButtonLink>
        </div>
      </nav>
    </header>
  );
}