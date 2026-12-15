import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  type CallToolResult,
} from "@modelcontextprotocol/sdk/types.js";
import { checkQuota } from "./quota.js";
import { getTool, TOOLS } from "./tools.js";

export function createMcpServer(): Server {
  const server = new Server(
    { name: "xn-data-mcp", version: "0.1.1" },
    { capabilities: { tools: {} } },
  );

  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: TOOLS.map((tool) => ({
      name: tool.name,
      description: tool.description,
      inputSchema: tool.inputSchema,
    })),
  }));

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args = {} } = request.params;
    const tool = getTool(name);

    if (!tool) {
      return {
        isError: true,
        content: [
          {
            type: "text" as const,
            text: JSON.stringify({ ok: false, error: `Unknown tool: ${name}` }),
          },
        ],
      };
    }

    const quota = checkQuota();
    if (!quota.allowed) {
      return {
        isError: true,
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                ok: false,
                error: "Free daily quota exceeded (100 calls/day)",
                hint: "Set XN_LICENSE_KEY for Pro, or see PRICING.md to upgrade.",
              },
              null,
              2,
            ),
          },
        ],
      };
    }

    try {
      return (await tool.handler(args as Record<string, unknown>)) as CallToolResult;
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                ok: false,
                tool: name,
                error: error instanceof Error ? error.message : String(error),
              },
              null,
              2,
            ),
          },
        ],
      };
    }
  });

  return server;
}
