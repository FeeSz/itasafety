import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerGetCompanyInfoTool } from "./tools/get-company-info";
import { registerListCategoriesTool } from "./tools/list-categories";
import { registerListFeaturedProductsTool } from "./tools/list-featured-products";
import { registerSearchProductsTool } from "./tools/search-products";

export function createItaSafetyMcpServer() {
  const server = new McpServer({
    name: "itasafety-mcp",
    title: "ItaSafety",
    version: "0.2.0",
  });

  registerListCategoriesTool(server);
  registerListFeaturedProductsTool(server);
  registerSearchProductsTool(server);
  registerGetCompanyInfoTool(server);

  return server;
}
