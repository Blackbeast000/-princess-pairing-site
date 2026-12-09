# Royal Empire Firebase setup

Firebase project: royal-empire-premium

## Client files
- firebase-config.js: public web SDK config
- checkout.js: Email/Password Auth + paymentRequests submission
- king-payment.html / queen-payment.html: payment checkout pages

## Payment workflow
A signed-in customer submits a payment request with status pending. Firestore rules allow a customer to create/read only their own request. Admin One can review King requests; Admin Two can review Queen requests. Admins need custom claims adminRole="one" or adminRole="two" assigned by a trusted Firebase Admin SDK process. Do not put admin keys/passwords or service-account credentials in public HTML/JS.

## Deploy Firestore rules
Copy firestore.rules into Firebase Console → Firestore Database → Rules, then Publish.

## Required before live admin approval
1. Create Admin One and Admin Two Firebase accounts (email/password).
2. Assign their adminRole claims securely with Firebase Admin SDK from a trusted server/Cloud Function.
3. Build/enable dashboards to list requests and update approved/rejected status, and write premiumAccess records.
4. Add a trusted approval function that writes premiumAccess/{uid} with King/Queen entitlement only after admin review. Never trust a client-side status or user-supplied claim.
5. For Supabase image uploads, configure a private bucket and a server/Edge Function that verifies Firebase admin claims before using Supabase service-role key. Never expose service-role key in the website.

## Note
The 33-minute timer is a browser-side session window, not proof of payment. The payment request remains pending until an admin verifies the transfer.
