import type { SiteSettings } from "@/sanity/types";
import { AnnouncementBar } from "@/components/AnnouncementBar";

export function Header({
  announcement,
}: {
  announcement?: SiteSettings["announcement"];
}) {
  return <AnnouncementBar announcement={announcement} />;
}