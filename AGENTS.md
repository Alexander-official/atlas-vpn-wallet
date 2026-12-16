<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Auth is username+password via synthetic emails (`toEmail` in src/lib/auth.ts) with auto-confirm; never ask users for email.
- Balances are changed only by SECURITY DEFINER RPCs (`buy_plan`, `approve_topup`); profiles grants allow users to update only tg_username/last_seen.
- UI strings live in src/lib/i18n.tsx for ru/tr/en/tk; admin panel is Turkish-only.
- Chat and presence use polling (react-query refetchInterval), not realtime, to keep it simple.
- VPN keys are provisioned on purchase via the Xray panel API (src/lib/vpn.server.ts, secrets PANEL_RU_* for ruble purchases, PANEL_TM_* for manat purchases); panel username is `web_<site username>`; on failure the purchase stays and admin fills the key manually.
- Admin Telegram notifications go through the user's own bot (TELEGRAM_BOT_TOKEN, TELEGRAM_ADMIN_CHAT_ID) from server code; message text is built server-side from DB rows.
- Admin accounts never see customer pages: `_authenticated` beforeLoad puts `isAdmin` in context; dashboard/support redirect admins to /admin and vice versa. Why: admin answers support as a DM inbox, not as a customer.
- Plan texts per language live in `plans.translations` jsonb and are read via `planText`; explicit blanks stay blank, and only Russian or numeric titles may use base fields. Why: deleting a localized line must not restore Russian copy.
- No separate connect-guide page; setup help is the collapsible ConnectHelp inside each subscription card. Why: owner rejected the /guide page.
- Seasonal decoration stays in NewYearDecorations with semantic CSS tokens, pointer-events disabled and reduced-motion support; preserve the existing site setting so visual changes never alter admin controls.

- Plan editor keeps unfinished country/feature rows in per-language state and serializes on save; never serialize blank rows on each keystroke, because adding/editing a row would discard it.
- Telegram admin commands verify identical sender/private-chat IDs against configured primary/additional admin IDs, and all writes use service-only idempotent RPCs; never trust a callback or username alone.
- Binance ID transfers use expiring, uniquely-valued USDT intents and exact receiver/amount/time matching; only the service-only completion RPC credits a verified transfer, and Binance Pay is deferred.

- User directory filtering and subscription status calculations live in src/lib/admin-users.ts and are tested; directory queries fetch ordered batches so accounts and subscriptions are not silently truncated.

- Admin password changes use authenticated self-service Auth updateUser only after re-verifying the same account with its current password; never use a privileged account reset.

- VPN provisioning only creates after a 404 lookup and requires usable inbounds, successful reset and nonempty subscription; persist errors cannot be reported as provisioning success. Every create/extend sends all panel inbound tags so keys include every host (empty inbound lists gave keys with no servers).

- Telegram notifications fan out to deduplicated configured recipients, while command replies go only to the verified caller; never broadcast command responses.

- The legacy traffic_gb_month columns hold full-subscription GB quotas; pass them as trafficGbTotal and provision with no_reset for purchases and both gift paths. Why: quotas are for the entire term, not renewed monthly; retaining column names keeps deployed RPCs compatible.

- SubscriptionCard owns post-purchase display and inline ConnectHelp; subscription-display computes expiry labels only, never live connectivity or remaining traffic. Why: keep presentation consistent without changing provisioning or billing.

- Shop purchases go only through the `buy_product` RPC (stock row → instant delivery, else pending); delivery and cancel/refund go through `admin_deliver_order` / `admin_cancel_order`. Orders have no direct write grants. Why: balance and stock must change atomically.
- Shop copy uses `shopText` (src/lib/shop.ts): names fall back to the base value, other text never borrows another language.
- Product images: private `product-images` bucket, admin-only storage rules; visitors get signed URLs for published products only via `getProductImageUrls`. Never add a visitor read policy (security finding).
- RU/TM country choice governs VPN only; the shop lists every product priced in any currency (`sellable`), shows both prices, and the buyer picks the paying currency (`payRegion` sets the default).
- Shop discounts: per-option `sale_price_rub/tmt` (0 = none), valid only below the regular price; keep `salePrice` (shop.ts) in step with `buy_product`. Percent is computed, never stored.
- Exchange is request-based: `create_exchange_request` snapshots the admin rate and payout; admins close requests by hand. Never credit balances from an exchange request.
- Shop/exchange admin screens live in src/components/admin/*, not in admin.tsx. Why: admin.tsx is already very large.
- Money formats stored ₽/TMT values directly; never add display-only currency conversion, except the informational "≈ USDT" shop price (`usdtPrice`: TMT price ÷ `site_settings.usdt_tmt_rate`), which is never charged.
- Phone navigation is the bottom tab bar in ProductNavigation (md:hidden, hidden on /support and for admins); the phone header keeps only links the bar lacks. Why: header links were clipped on iPhones.
- Home ad banners: `banners` table, images under `banners/` in the private product-images bucket, signed only for active rows via `getBannerImageUrls`; links pass `safeBannerLink`.
