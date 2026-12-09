# Royal Empire — Supabase backend setup

Website: https://blackbeast000.github.io/-princess-pairing-site/
Supabase project: Royal-Empire-Assets (hqouhymdzknjgjofftut)

## Website migration
- `supabase-config.js` contains the public Supabase URL and publishable browser key (safe to expose with RLS).
- `checkout.js` uses Supabase Auth email/password and inserts payment requests into `public.payment_requests`.
- Checkout reads bot-specific OPay details and pricing from `public.bot_settings`.
- `admin-dashboard.js` uses Supabase Auth, checks the signed-in user's `public.admin_users` role, lists its permitted bot payment requests, and reviews through the `review_payment_request` Postgres RPC.
- Firebase is no longer imported by checkout or admin dashboard. The old Firebase config/functions files may remain in the repository for reference but are unused by these pages.

## Admin accounts
1. In Supabase Dashboard → Authentication → Users, create the two admin users with email/password.
2. In SQL Editor, assign roles to their Auth UUIDs (replace both sample UUIDs with the real IDs):
   ```sql
   insert into public.admin_users(user_id, admin_role)
   values ('ADMIN_ONE_AUTH_UUID', 'one'), ('ADMIN_TWO_AUTH_UUID', 'two')
   on conflict (user_id) do update set admin_role = excluded.admin_role;
   ```
3. Admin One can manage/review King + Prince. Admin Two can manage/review Queen + Princess. The database RPC checks the role server-side; do not add admin passwords or keys to public website files.

## Security notes
- Keep RLS enabled. The browser only uses the Supabase publishable key, never a service-role or secret key.
- Payment requests are created by authenticated users and RLS restricts insert/view to their own user ID.
- Admin review must only occur through the `review_payment_request` RPC, which checks admin role and allowed bot.
- The 3-minute countdown is a front-end submission timer, not proof or automatic verification of bank transfer.
- Email confirmation may be enabled in Supabase Auth; users must confirm email and sign in before submitting.

## Current account settings
King: OPay / Oluwaseyi / 8121146193 / ₦3,000
Queen: OPay / Aduke Abdulsalam / 9165386625 / ₦3,000
Prince and Princess currently have ₦3,000 pricing but no payment account configured in `bot_settings`.
