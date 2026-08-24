import { createFileRoute } from "@tanstack/react-router";
import { handleMcpProtectedResourceMetadata } from "@/lib/mcp/http";

export const Route = createFileRoute("/.well-known/oauth-protected-resource")({
  server: {
    handlers: {
      ANY: ({ request }) => handleMcpProtectedResourceMetadata(request),
    },
  },
});
