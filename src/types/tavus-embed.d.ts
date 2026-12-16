import type { HTMLAttributes } from "react";

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "tavus-embed": HTMLAttributes<HTMLElement> & {
        "deployment-id"?: string;
        "conversational-context"?: string;
        "custom-greeting"?: string;
        "memory-stores"?: string;
        layout?: "inline" | "full-screen";
        "camera-on-start"?: "on" | "off";
      };
    }
  }
}

export {};