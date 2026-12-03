import type { IncomingMessage, ServerResponse } from "node:http";
import { SubakoClient } from "@subako-ai/sdk";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv, type Plugin } from "vite";

/**
 * The page's backend, as two routes on Vite's dev server: one creates a
 * session with the agent, the other mints a token for it. The API key stays
 * here; the page only ever holds session tokens.
 */
function sessions(env: Record<string, string>): Plugin {
	const baseUrl = env["SUBAKO_BASE_URL"] || "https://api.jp.cloud.subako.ai";
	const apiKey = env["SUBAKO_API_KEY"];
	const agentId = env["SUBAKO_AGENT_ID"];
	if (!apiKey || !agentId) {
		throw new Error("Set SUBAKO_API_KEY and SUBAKO_AGENT_ID in app/.env; the README says how.");
	}
	const subako = new SubakoClient({ baseUrl, apiKey });

	const send = (response: ServerResponse, status: number, type: string, body: string): void => {
		response.writeHead(status, { "content-type": type });
		response.end(body);
	};

	async function handle(request: IncomingMessage, response: ServerResponse): Promise<boolean> {
		const url = new URL(request.url ?? "/", "http://localhost");
		if (url.pathname === "/api/session" && request.method === "POST") {
			// A real backend signs the person in here, and creates the session for them.
			const created = await subako.sessions.create({ agent_id: agentId!, display_name: "Trip planner" });
			send(response, 201, "application/json", JSON.stringify({ sessionId: created.id, baseUrl }));
			return true;
		}
		const token = /^\/api\/session\/([^/]+)\/token$/.exec(url.pathname);
		if (token !== null && request.method === "GET") {
			// A real backend checks that this session is the signed-in person's before minting.
			const minted = await subako.sessions.mintToken(token[1]!);
			if (!("session_token" in minted)) {
				throw new Error("the mint was a replay and carried no token");
			}
			send(response, 200, "text/plain", minted.session_token);
			return true;
		}
		return false;
	}

	return {
		name: "subako-sessions",
		configureServer(server) {
			server.middlewares.use((request, response, next) => {
				handle(request, response).then(
					(handled) => handled || next(),
					(error: unknown) => {
						console.error(error);
						send(response, 500, "text/plain", String(error));
					},
				);
			});
		},
	};
}

export default defineConfig(({ mode }) => ({
	plugins: [react(), sessions(loadEnv(mode, process.cwd(), "SUBAKO_"))],
	server: { port: 5173, strictPort: true },
}));
