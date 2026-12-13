# Process Collaboration Hub

Document review and approval: Next.js, TypeScript, Tailwind, Supabase (sign-in, database, file storage).

## 1. Set up Supabase (once)
1. supabase.com > sign in with GitHub. If asked for a **New organization** first: any name, type **Personal**, plan **Free**, then create it. Next, **New project** inside it.
   While creating it: tick **Enable Data API**, leave **Grant API access to new tables automatically** unticked, and tick **Enable RLS on new tables**.
2. SQL Editor > New query > paste all of `supabase/schema.sql` > Run.
3. Authentication > Users > Add user > Create new user (tick Auto Confirm). The first user becomes the Analyst. Add a reviewer.
4. In the Authentication sign-up settings, turn off "Allow new users to sign up".
5. Copy the Project URL and the anon / publishable key. Never use the secret / service_role key in this app.

## 2. Put the code on GitHub
1. Unzip the project.
2. github.com > New repository > name it `process-collaboration-hub` > **Private** > Create.
3. Click "uploading an existing file", drag in everything inside the unzipped folder, then Commit changes.

## 3. Publish with Vercel
1. vercel.com > sign in with GitHub > Add New > Project > import the repository.
2. Under Environment Variables add:
   - `NEXT_PUBLIC_SUPABASE_URL` = your Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = your anon / publishable key
3. Deploy, then open the link and sign in.

Vercel's free plan is meant for personal, non-commercial use. Company use needs a paid plan or approved hosting.

## 4. Test it (about 10 minutes)
Use a test PDF, not a real company document. Use two browsers, or a normal and a private window.
1. Analyst: upload a PDF, open it, Start review, choose the reviewer and due date.
2. Reviewer: My Reviews > Review. Select text, add a comment, then choose Acceptable.
3. Analyst: reply to the comment and resolve it, then Close review.

## Sign in with Microsoft (needs your IT team)
1. IT: in Microsoft Entra ID, register a **Web** app for "this organisation only", with redirect URI `https://<project-ref>.supabase.co/auth/v1/callback`.
2. IT: create a client secret. Recommended: add the `xms_edov` and `email` optional claims (see Supabase's "Login with Azure" guide).
3. Supabase > Authentication > Sign In / Providers > Azure: enter the client ID, the secret **value**, and the tenant URL `https://login.microsoftonline.com/<tenant-id>`.
4. Supabase > Authentication > URL Configuration: set the Site URL to your Vercel address and add `<your address>/login` as a redirect URL.
5. Vercel: add `NEXT_PUBLIC_MICROSOFT_LOGIN` = `true` and redeploy.
6. Keep new sign-ups **off**. Add each person's work email under Users first; only they can then get in.

This has not been tested: it needs a real Microsoft tenant.

## Run on your own computer (optional)
Copy `.env.example` to `.env.local`, fill it in, then `npm install` and `npm run dev`.

## Status
**Working (tested against a local stand-in for Supabase, not yet the live service):** sign-in, roles and access rules,
PDF upload (single and multiple, 20 MB), search/filter/sort, parallel and sequential reviews, text-anchored comments,
replies, resolve, review submission, new versions, closing, in-app notifications, activity history.

**Left out on request:** approvals. The database still supports them if needed later.

**Not built yet:** DOCX files, Outlook email, deadline reminders and escalations (n8n), editing reviewers or due dates
after a review starts, notification preferences, user invitations inside the app, SharePoint, OneDrive, Teams, staff directory sync.
The Microsoft sign-in button is built but not tested (see above).
The dashboard and lists show overdue work, but no overdue notification is sent.

**Good to know**
- There is no download button, but a signed-in participant with technical skill can still save a file they are allowed to view.
- Screens refresh every 30 seconds; they are not instant.
- The lists load up to 1,000 records each. That is fine for a pilot; add paging before wider use.

## Where things are
| What | Where |
|---|---|
| Database and permission rules | `supabase/schema.sql` |
| Screens | `app/` |
| Shared pieces (sidebar, viewer, comments) | `components/` |
| Data loading and types | `lib/` |
| Colours | `app/globals.css` |
