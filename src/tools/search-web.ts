import { z } from "zod";
import { tool } from "ai";

export function makeSearchWebTool(apiKey: string) {
  return tool({
    description:
      "Search the web for current information. Use this tool when the user needs  to find up-to-date information from the web, such as news, events, or recent developments.",
    inputSchema: z.object({
      query: z.string(),
      maxResults: z.number().nullable(),
    }),
    execute: async ({ query, maxResults }) => {
      if (!apiKey) return { error: "API key is not configured, tell the user" };

      try {
        const response = await fetch("https://api.tavily.com/search", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            api_key: apiKey,
            query,
            max_results: maxResults ?? 5,
            search_depth: "basic",
          }),
        });
        const data = (await response.json()) as any;
        const results = (data.results ?? []).map((r) => ({
          title: r.title ?? "",
          content: r.content ?? "",
          url: r.url ?? "",
        }));
        return { results };
      } catch (e) {
        return { error: `Search failed with some error:` };
      }
    },
  });
}
