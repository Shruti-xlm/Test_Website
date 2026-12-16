import type { SiteSettings } from "@/sanity/types";
import { Container } from "@/components/ui/Container";

export function Header({
  announcement,
}: {
  announcement?: SiteSettings["announcement"];
}) {
  if (announcement?.show === false || !announcement?.text) return null;

  return (
    <div
      role="region"
      aria-label="Announcement"
      className="border-b border-primary bg-primary py-2 text-body-sm text-on-primary"
    >
      <Container className="py-0 text-center">
        {announcement.text}
        {announcement.href && (
          <>
            {" "}
            <a
              href={announcement.href}
              className="font-bold underline underline-offset-4"
            >
              Learn more
            </a>
          </>
        )}
      </Container>
    </div>
  );
}