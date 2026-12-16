import Image from "next/image";
import Link from "next/link";
import type { SiteSettings } from "@/sanity/types";
import { urlFor } from "@/sanity/image";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

export function Navbar({ settings }: { settings: SiteSettings }) {
  const logoUrl = settings.logo
    ? urlFor(settings.logo).height(44).fit("max").url()
    : null;
  const logoAlt = settings.logo?.alt ?? settings.siteName ?? "Site";

  const navLinks = (settings.navbar ?? []).filter((item) => !item.isButton);
  const ctaItem = (settings.navbar ?? []).find((item) => item.isButton);

  return (
    <header className="sticky top-0 z-40 border-b border-ink-200 bg-surface/90 shadow-[var(--shadow-1)] backdrop-blur-md">
      <Container className="flex items-center justify-between gap-4 py-3">
        <Link href="#home" className="font-bold text-primary">
          {logoUrl ? (
            <Image src={logoUrl} alt={logoAlt} width={160} height={40} className="h-9 w-auto" />
          ) : (
            settings.siteName ?? "xLM Continuous Intelligence"
          )}
        </Link>
        <ul className="hidden items-center gap-1 lg:flex">
          {navLinks.map((item) => (
            <li key={`${item.href}-${item.label}`}>
              <a
                href={item.href}
                className="rounded-xs px-3 py-2 text-body-sm font-semibold text-ink-600 hover:bg-blue-50 hover:text-primary"
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>
        {ctaItem?.label && (
          <ButtonLink href={ctaItem.href ?? "#contact"} size="sm" className="hidden lg:inline-flex">
            {ctaItem.label}
          </ButtonLink>
        )}
      </Container>
      <nav className="border-t border-ink-100 px-4 py-2 lg:hidden" aria-label="Primary mobile">
        <ul className="flex gap-2 overflow-x-auto">
          {navLinks.map((item) => (
            <li key={`m-${item.href}`} className="shrink-0">
              <a href={item.href} className="rounded-xs bg-ink-50 px-2 py-1 text-caption font-semibold text-ink-700">
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}