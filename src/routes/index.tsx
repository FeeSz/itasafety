import { createFileRoute, redirect } from "@tanstack/react-router";
import EntryLanding from "@/components/landing/EntryLanding";
import { resolveLandingEntry } from "@/lib/landing-entry.functions";
import { pageMeta, SITE_URL } from "@/lib/seo";

const LANDING_DESCRIPTION =
  "Conheça a ItaSafety, explore soluções em equipamentos de proteção individual e organize uma solicitação de cotação para sua empresa.";

export const Route = createFileRoute("/")({
  beforeLoad: async () => {
    const { hasSeenLanding } = await resolveLandingEntry();

    if (hasSeenLanding) {
      throw redirect({ to: "/catalogo", replace: true });
    }
  },
  head: () => {
    const base = pageMeta({
      title: "ItaSafety | Proteção individual para empresas",
      description: LANDING_DESCRIPTION,
      path: "/",
    });
    return {
      ...base,
      links: [
        ...base.links,
        { rel: "preconnect", href: "https://unpkg.com", crossOrigin: "anonymous" },
        { rel: "dns-prefetch", href: "https://unpkg.com" },
      ],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "Organization",
                name: "ItaSafety",
                url: SITE_URL,
                logo: `${SITE_URL}/favicon-mark.png`,
              },
              {
                "@type": "WebSite",
                name: "ItaSafety",
                url: SITE_URL,
              },
            ],
          }),
        },
      ],
    };
  },
  component: EntryLanding,
});
