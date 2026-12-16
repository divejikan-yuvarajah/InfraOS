import type { AuthLocale } from "@/lib/auth/types";

import { NEXUS_EN, type NexusMessages } from "./messages-en";
import { NEXUS_SI } from "./messages-si";
import { NEXUS_TA } from "./messages-ta";

export type { NexusMessages };

export const NEXUS_COPY: Record<AuthLocale, NexusMessages> = {
  en: NEXUS_EN,
  si: NEXUS_SI,
  ta: NEXUS_TA,
};

export const getNexusCopy = (locale: AuthLocale): NexusMessages => NEXUS_COPY[locale] ?? NEXUS_EN;

export function fillNexusTemplate(template: string, params: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    params[key] !== undefined ? String(params[key]) : `{${key}}`,
  );
}
