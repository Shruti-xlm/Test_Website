import Image from "next/image";
import Link from "next/link";
import type { SiteSettings } from "@/sanity/types";
import { urlFor } from "@/sanity/image";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

export function Footer({ settings }: { settings: SiteSettings }) {
  const footer = settings.footer;
  const year = new Date().getFullYear();

  const logoUrl = settings.logo
    ? urlFor(settings.logo).height(36).fit("max").url()
    : null;

  return (
    <footer className="mt-auto border-t border-ink-200 bg-ink-950 text-ink-300">
      <Container className="py-12">
        <div className="flex flex-col gap-6 border-b border-ink-700 pb-10 md:flex-row md:items-center md:justify-between">
          <div>
            {logoUrl ? (
              <Image src={logoUrl} alt="" width={120} height={32} className="h-8 w-auto brightness-0 invert" />
            ) : (
              <span className="text-body-lg font-bold text-on-primary">{settings.siteName}</span>
            )}
            <p className="mt-3 max-w-md text-body text-ink-400">{footer?.tagline}</p>
          </div>
          <ButtonLink href="#contact" size="md">
            Talk to us
          </ButtonLink>
        </div>

        <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {(footer?.columns ?? []).map((column) => (
            <div key={column.heading}>
              <h2 className="ds-eyebrow text-ink-400">{column.heading}</h2>
              <ul className="mt-4 space-y-2">
                {(column.links ?? []).map((link) => (
                  <li key={`${column.heading}-${link.label}`}>
                    <Link href={link.href ?? "#"} className="text-body text-ink-400 hover:text-on-primary">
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
                  className="rounded-xs border border-ink-700 px-3 py-1 text-caption font-bold text-ink-300 hover:border-primary hover:text-on-primary"
                >
                  {social.platform}
                </a>
              </li>
            ))}
          </ul>
        )}

        <p className="mt-10 text-caption text-ink-500">
          {footer?.copyright ?? `© ${year} ${settings.siteName ?? "Demo"}.`}
        </p>
      </Container>
    </footer>
  );
}