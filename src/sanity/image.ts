import { createImageUrlBuilder, type SanityImageSource } from "@sanity/image-url";
import { client } from "./client";

const builder = createImageUrlBuilder(client);

export function urlFor(source: SanityImageSource | undefined | null) {
  if (!source) return builder.image("");
  return builder.image(source);
}