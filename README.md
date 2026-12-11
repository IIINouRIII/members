# Members

A website with a real login: email and password, a session that survives a
reload, and notes that only their owner can read. The site is static HTML on
GitHub Pages. Supabase holds the accounts and the data.

Live: https://iiinouriii.github.io/members/

## The idea

GitHub Pages can serve files, but it cannot keep accounts. Supabase Auth does
that part: it stores the email and a password hash, and it gives the browser a
token after a sign-in. The data sits in a Postgres table with row-level rules.
The rules compare each row with the signed-in user, so a query for another
person's notes returns nothing, even when someone calls the API directly.

The publishable key in `docs/config.js` is public on purpose. It names the
project; it does not grant access. The rules do that.

## Setup

1. Create a free project at https://supabase.com/dashboard.
2. Open **SQL Editor**, paste `docs/supabase.sql`, and run it. That creates the
   `notes` table, turns on row-level security, and adds the three rules.
3. Open **Project Settings → API Keys**. Copy the project URL and the
   publishable key (`sb_publishable_…`).
4. Put both in `docs/config.js` and reload the page.
5. In **Authentication → URL Configuration**, set the **Site URL** to your site
   address, for example `https://iiinouriii.github.io/members/`.

For the fastest first test, turn **Confirm email** off in
**Authentication → Providers → Email**. A new account then has a session at
once. Turn it back on for a real site: new people must then open the link in
the email before they can sign in.

## What the page does

- **Sign in** with email and password. A wrong pair gets one plain message, so
  the page does not reveal which account exists.
- **Create account**. With confirmation on, the page asks for the email link.
- **Session**. A reload keeps the user signed in. Sign out clears it.
- **Notes**. Add and delete. The table has rules for select, insert and delete.
- **Not connected**. Before `config.js` holds a project, the page shows the
  setup steps instead of a form that cannot work.

## Security notes, said plainly

- **Never put the secret key in this page.** A `sb_secret_…` or `service_role`
  key skips every rule. It belongs on a server, not in a public file.
- **The HTML is public.** Anyone can read `app.js`. That is normal for a static
  site. The protection is in the database rules, not in hidden code.
- **The session lives in the browser.** Any script on the page could read it.
  Keep third-party scripts out, and keep the page small.
- **Email is the identity.** Without confirmation, anyone can type any address.
- **No roles yet.** Every signed-in user is `authenticated`. A site with an
  admin area needs a role column and more rules.
- **The free plan is fine for a small site.** 50,000 monthly active users are
  included.

## Tests

Open `docs/tests.html`. It loads the page with a test double for Supabase and
checks the page logic: wrong password message, short password stop, session
view, note add and delete, sign out, sign-up with confirmation. It runs in the
browser and needs no account.

The double is not the service. It proves the page wiring, not that Supabase
answers. The real flow needs a project and two keys — test it after step 4
above.

## Files

- `docs/index.html` — the page.
- `docs/app.js` — sign-in, session, notes.
- `docs/config.js` — project URL and publishable key.
- `docs/supabase.sql` — table and rules.
- `docs/tests.html` and `docs/tests/fake-supabase.js` — page tests.

MIT license.
