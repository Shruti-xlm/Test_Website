import Image from "next/image";
import Link from "next/link";
import type { SiteSettings } from "@/sanity/types";
import { urlFor } from "@/sanity/image";
import { XlmLogo } from "@/components/brand/XlmLogo";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

export function Footer({ settings }: { settings: SiteSettings }) {
  const footer = settings.footer;
  const year = new Date().getFullYear();

  const logoUrl = settings.logo
    ? urlFor(settings.logo).height(36).fit("max").url()
    : null;

  return (
    <footer className="mt-auto border-t border-ink-200 bg-ground text-ink-600">
      <Container className="max-w-[1200px] px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 border-b border-ink-200/60 pb-10 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-6">
            <Link href="#home" aria-label="Go to homepage">
              {logoUrl ? (
                <Image src={logoUrl} alt="" width={120} height={32} className="h-8 w-auto" />
              ) : (
                <XlmLogo />
              )}
            </Link>
            {(footer?.social?.length ?? 0) > 0 ? (
              <ul className="flex flex-wrap gap-3">
                {footer!.social!.map((social) => (
                  <li key={social.platform}>
                    <a
                      href={social.url ?? "#"}
                      className="text-sm font-medium text-ink-950 transition-ui hover:text-primary"
                    >
                      {social.platform}
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <ButtonLink href="#contact" size="md">
            Contact Now
          </ButtonLink>
        </div>

        <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {(footer?.columns ?? []).map((column) => (
            <div key={column.heading}>
              <h2 className="font-heading text-sm font-semibold tracking-tight text-ink-950">
                {column.heading}
              </h2>
              <ul className="mt-4 space-y-2">
                {(column.links ?? []).map((link) => (
                  <li key={`${column.heading}-${link.label}`}>
                    <Link
                      href={link.href ?? "#"}
                      className="text-body text-ink-500 transition-ui hover:text-primary"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {(footer?.social?.length ?? 0) > 0 && (
          <ul className="mt-10 flex flex-wrap gap-2">
            {footer!.social!.map((social) => (
              <li key={social.platform}>
                <a
                  href={social.url ?? "#"}
                  className="rounded-full border border-ink-200 px-3 py-1 text-caption font-medium text-ink-500 transition-ui hover:border-primary hover:text-primary"
                >
                  {social.platform}
                </a>
              </li>
            ))}
          </ul>
        )}

      </Container>
      <div className="border-t border-ink-200/60 bg-ground/80">
        <Container className="max-w-[1200px] px-3 py-4 sm:px-6 lg:px-8">
          <p className="text-xs text-ink-500">
            {footer?.copyright ?? `© ${year} ${settings.siteName ?? "Demo"}.`} All rights reserved.
          </p>
        </Container>
      </div>
    </footer>
  );
}