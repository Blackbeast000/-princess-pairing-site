# Royal Empire Firebase setup

Firebase project: royal-empire-premium

## Website files
- firebase-config.js: public Firebase web config
- checkout.js and King/Queen payment pages: customer Email/Password login and payment request creation
- admin-one.html: Admin One (King + Prince)
- admin-two.html: Admin Two (Queen + Princess)
- admin-dashboard.js: Firebase login, secure role claim, payment request list and approve/reject UI
- firestore.rules: customer/admin read permissions; client writes to payment status and premium access are blocked

## Set up admin Firebase accounts
1. In Firebase Console → Authentication → Users, create two admin accounts using email/password. Keep their emails/passwords private.
2. Deploy the Cloud Functions in the `functions/` folder from the repository using Firebase CLI.
3. Set the admin keys as server secrets (run from your local project folder):
   ```bash
   firebase functions:secrets:set ADMIN_ONE_KEY
   firebase functions:secrets:set ADMIN_TWO_KEY
   ```
   Enter `Prince3333` for ADMIN_ONE_KEY and `Queen3333` for ADMIN_TWO_KEY when prompted. Do not place either key in website source files.
4. Deploy functions:
   ```bash
   cd functions
   npm install
   cd ..
   firebase deploy --only functions
   ```
   Make sure Firebase CLI is logged in and the project selected is `royal-empire-premium` (`firebase use royal-empire-premium`).
5. Deploy Firestore rules from the repository or paste `firestore.rules` into Firebase Console → Firestore Database → Rules → Publish.

## Admin login
- Admin One dashboard: https://blackbeast000.github.io/-princess-pairing-site/admin-one.html
- Admin Two dashboard: https://blackbeast000.github.io/-princess-pairing-site/admin-two.html
Each admin signs in using their Firebase email/password plus their assigned admin key. On successful key validation, the trusted callable function sets the Firebase custom claim. Refreshing the ID token enables the admin-only dashboard permissions.

## Access restrictions
- Admin One can list and review King payment requests only.
- Admin Two can list and review Queen payment requests only.
- Payment approvals/rejections go through the callable function, which validates the role and matching product server-side.
- An approved payment writes a premiumAccess record for that customer/product.
- Admin keys are checked by Cloud Functions secrets; they are not stored in public HTML/JS.
- The dashboard currently handles payment review. Bot image upload, account-number editing, and full Prince/Princess controls are not yet built.

## Payment workflow notes
The browser countdown is 3 minutes (03:00), not proof of payment. Admins must verify transfer details before approving. Approval creates a premium entitlement; it does not itself verify bank transfers automatically.

## Supabase image uploads
For Admin One image uploads, use a private bucket and an authenticated backend/Edge Function that validates Firebase admin claims before using a Supabase service-role key. Never expose the service-role key in the website.
