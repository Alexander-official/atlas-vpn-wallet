import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/telegram/webhook")({
  server: { handlers: {
    GET: async () => Response.json({ service: "shopzara-telegram-v1" }),
    POST: async ({ request }) => {
      const token = process.env["TELEGRAM_BOT_TOKEN"];
      if (!token) return new Response("Unavailable", { status: 503 });
      const { verifyWebhook, telegramUpdateSchema, handleTelegramUpdate } = await import("@/lib/telegram-admin.server");
      if (!verifyWebhook(request.headers.get("X-Telegram-Bot-Api-Secret-Token") ?? "", token)) return new Response("Unauthorized", { status: 401 });
      const parsed = telegramUpdateSchema.safeParse(await request.json().catch(() => null));
      if (!parsed.success) return new Response("Invalid update", { status: 400 });
      const { telegramCredentials } = await import("@/lib/telegram.server");
      await handleTelegramUpdate(parsed.data, telegramCredentials());
      return Response.json({ ok: true });
    },
  } },
});