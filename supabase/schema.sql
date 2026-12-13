-- Process Collaboration Hub: database, permissions and workflow rules.
-- Run this whole file once in Supabase: SQL Editor > New query > paste > Run.

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null,
  role text not null default 'member' check (role in ('analyst','member'))
);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) > 0),
  description text not null default '',
  category text not null default '',
  owner_id uuid not null references public.profiles(id),
  status text not null default 'draft' check (status in
    ('draft','awaiting_review','in_review','awaiting_approval','reviewed','approved','rejected','changes_requested')),
  current_version int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.document_versions (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  version int not null,
  file_path text not null unique,
  file_name text not null,
  uploaded_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  unique (document_id, version)
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  version int not null,
  instructions text not null default '',
  due_date date not null,
  sequence text not null default 'parallel' check (sequence in ('parallel','sequential')),
  status text not null default 'open' check (status in ('open','awaiting_approval','completed','closed','cancelled')),
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  closed_at timestamptz
);

create table public.assignments (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references public.reviews(id) on delete cascade,
  user_id uuid not null references public.profiles(id),
  kind text not null check (kind in ('reviewer','approver')),
  position int not null,
  status text not null default 'pending' check (status in ('pending','in_progress','submitted')),
  outcome text check (outcome in ('acceptable','changes_required','approved','rejected','returned')),
  note text not null default '',
  assigned_at timestamptz not null default now(),
  decided_at timestamptz,
  unique (review_id, user_id, kind)
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  review_id uuid not null references public.reviews(id) on delete cascade,
  version int not null,
  parent_id uuid references public.comments(id) on delete cascade,
  author_id uuid not null references public.profiles(id),
  page int,
  quote text,
  rects jsonb,
  body text not null check (length(trim(body)) > 0),
  resolved_at timestamptz,
  resolved_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  document_id uuid references public.documents(id) on delete cascade,
  message text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.activity (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  actor_id uuid not null references public.profiles(id),
  action text not null,
  created_at timestamptz not null default now()
);

-- A profile is created for every account. The first account becomes the Analyst.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, full_name, role) values (
    new.id, new.email, split_part(new.email, '@', 1),
    case when exists (select 1 from profiles) then 'member' else 'analyst' end);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- who can see what ----------
create function public.can_view(doc uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from documents d where d.id = doc and d.owner_id = auth.uid())
      or exists (select 1 from assignments a join reviews r on r.id = a.review_id
                 where r.document_id = doc and a.user_id = auth.uid() and r.status <> 'cancelled')
$$;

alter table profiles enable row level security;
alter table documents enable row level security;
alter table document_versions enable row level security;
alter table reviews enable row level security;
alter table assignments enable row level security;
alter table comments enable row level security;
alter table notifications enable row level security;
alter table activity enable row level security;

-- Signed-in users may read. All changes go through the functions below.
create policy "read profiles" on profiles for select to authenticated using (true);
create policy "read documents" on documents for select to authenticated using (can_view(id));
create policy "read versions" on document_versions for select to authenticated using (can_view(document_id));
create policy "read reviews" on reviews for select to authenticated using (can_view(document_id));
create policy "read assignments" on assignments for select to authenticated
  using (exists (select 1 from reviews r where r.id = review_id and can_view(r.document_id)));
create policy "read comments" on comments for select to authenticated using (can_view(document_id));
create policy "read own notifications" on notifications for select to authenticated using (user_id = auth.uid());
create policy "read activity" on activity for select to authenticated using (can_view(document_id));

-- The app may only read these tables, whatever the project's "automatic access" setting is.
grant usage on schema public to authenticated;
revoke all on profiles, documents, document_versions, reviews, assignments, comments, notifications, activity
  from anon, authenticated;
grant select on profiles, documents, document_versions, reviews, assignments, comments, notifications, activity
  to authenticated;

-- ---------- helpers (not callable from the app) ----------
create function public.log_activity(doc uuid, what text) returns void
language sql security definer set search_path = public as $$
  insert into activity (document_id, actor_id, action) values (doc, auth.uid(), what);
  update documents set updated_at = now() where id = doc;
$$;

create function public.notify(who uuid, doc uuid, msg text) returns void
language sql security definer set search_path = public as $$
  insert into notifications (user_id, document_id, message)
  select who, doc, msg where who <> auth.uid();
$$;

-- ---------- workflow ----------
create function public.create_document(p_title text, p_description text, p_category text, p_path text, p_file_name text)
returns uuid language plpgsql security definer set search_path = public as $$
declare doc uuid;
begin
  if not exists (select 1 from profiles where id = auth.uid() and role = 'analyst') then
    raise exception 'Only an Analyst can upload documents'; end if;
  if split_part(p_path, '/', 1) <> auth.uid()::text then raise exception 'Invalid file path'; end if;
  insert into documents (title, description, category, owner_id)
    values (trim(p_title), p_description, p_category, auth.uid()) returning id into doc;
  insert into document_versions (document_id, version, file_path, file_name, uploaded_by)
    values (doc, 1, p_path, p_file_name, auth.uid());
  perform log_activity(doc, 'Document uploaded');
  return doc;
end $$;

create function public.add_version(p_doc uuid, p_path text, p_file_name text)
returns void language plpgsql security definer set search_path = public as $$
declare v int;
begin
  if not exists (select 1 from documents where id = p_doc and owner_id = auth.uid()) then
    raise exception 'Only the document owner can upload a new version'; end if;
  if split_part(p_path, '/', 1) <> auth.uid()::text then raise exception 'Invalid file path'; end if;
  update reviews set status = 'closed', closed_at = now()
    where document_id = p_doc and status in ('open','awaiting_approval','completed');
  update documents set current_version = current_version + 1, status = 'draft'
    where id = p_doc returning current_version into v;
  insert into document_versions (document_id, version, file_path, file_name, uploaded_by)
    values (p_doc, v, p_path, p_file_name, auth.uid());
  perform log_activity(p_doc, 'Version ' || v || ' uploaded');
end $$;

create function public.initiate_review(p_doc uuid, p_instructions text, p_due date, p_sequence text,
  p_reviewers uuid[], p_approvers uuid[])
returns uuid language plpgsql security definer set search_path = public as $$
declare d documents; rv uuid; u uuid; i int := 0;
begin
  select * into d from documents where id = p_doc and owner_id = auth.uid() for update;
  if not found then raise exception 'Only the document owner can start a review'; end if;
  if exists (select 1 from reviews where document_id = p_doc and status in ('open','awaiting_approval')) then
    raise exception 'This document already has a review in progress'; end if;
  if coalesce(cardinality(p_reviewers), 0) = 0 then raise exception 'Choose at least one reviewer'; end if;
  if p_due < current_date then raise exception 'The due date cannot be in the past'; end if;
  if auth.uid() = any(p_reviewers) or auth.uid() = any(coalesce(p_approvers, '{}')) then
    raise exception 'The owner cannot review or approve their own document'; end if;
  update reviews set status = 'closed', closed_at = now() where document_id = p_doc and status = 'completed';
  insert into reviews (document_id, version, instructions, due_date, sequence, created_by)
    values (p_doc, d.current_version, p_instructions, p_due, p_sequence, auth.uid()) returning id into rv;
  foreach u in array p_reviewers loop
    i := i + 1;
    insert into assignments (review_id, user_id, kind, position) values (rv, u, 'reviewer', i);
    if p_sequence = 'parallel' or i = 1 then
      perform notify(u, p_doc, 'You have been asked to review "' || d.title || '"'); end if;
  end loop;
  i := 0;
  foreach u in array coalesce(p_approvers, '{}') loop
    i := i + 1;
    insert into assignments (review_id, user_id, kind, position) values (rv, u, 'approver', i);
  end loop;
  update documents set status = 'awaiting_review' where id = p_doc;
  perform log_activity(p_doc, 'Review started');
  return rv;
end $$;

-- Called when a reviewer opens the document.
create function public.start_review(p_review uuid)
returns void language plpgsql security definer set search_path = public as $$
declare doc uuid;
begin
  select document_id into doc from reviews where id = p_review and status = 'open';
  if doc is null then return; end if;
  update assignments set status = 'in_progress'
    where review_id = p_review and user_id = auth.uid() and kind = 'reviewer' and status = 'pending';
  if found then
    update documents set status = 'in_review' where id = doc and status = 'awaiting_review';
  end if;
end $$;

create function public.submit_review(p_review uuid, p_outcome text, p_note text)
returns void language plpgsql security definer set search_path = public as $$
declare r reviews; a assignments; d documents; nxt uuid; u record;
begin
  select * into r from reviews where id = p_review for update;
  if r.status is distinct from 'open' then raise exception 'This review is not open'; end if;
  select * into a from assignments where review_id = p_review and user_id = auth.uid() and kind = 'reviewer';
  if not found then raise exception 'You are not a reviewer on this document'; end if;
  if a.status = 'submitted' then raise exception 'You have already submitted your review'; end if;
  if p_outcome not in ('acceptable','changes_required') then raise exception 'Choose an outcome'; end if;
  if r.sequence = 'sequential' and exists (select 1 from assignments where review_id = p_review
      and kind = 'reviewer' and position < a.position and status <> 'submitted') then
    raise exception 'An earlier reviewer has not submitted yet'; end if;
  update assignments set status = 'submitted', outcome = p_outcome, note = coalesce(p_note,''), decided_at = now()
    where id = a.id;
  select * into d from documents where id = r.document_id;
  perform log_activity(d.id, 'Review submitted: ' || replace(p_outcome, '_', ' '));
  perform notify(d.owner_id, d.id, 'A review was submitted for "' || d.title || '"');
  select user_id into nxt from assignments where review_id = p_review and kind = 'reviewer'
    and status <> 'submitted' order by position limit 1;
  if nxt is not null then
    update documents set status = 'in_review' where id = d.id;
    if r.sequence = 'sequential' then perform notify(nxt, d.id, 'It is your turn to review "' || d.title || '"'); end if;
  elsif exists (select 1 from assignments where review_id = p_review and kind = 'approver') then
    update reviews set status = 'awaiting_approval' where id = p_review;
    update documents set status = 'awaiting_approval' where id = d.id;
    for u in select user_id from assignments where review_id = p_review and kind = 'approver' loop
      perform notify(u.user_id, d.id, '"' || d.title || '" is ready for your approval');
    end loop;
  else
    update reviews set status = 'completed' where id = p_review;
    update documents set status = 'reviewed' where id = d.id;
  end if;
end $$;

create function public.decide(p_review uuid, p_outcome text, p_note text)
returns void language plpgsql security definer set search_path = public as $$
declare r reviews; a assignments; d documents; final text;
begin
  select * into r from reviews where id = p_review for update;
  if r.status is distinct from 'awaiting_approval' then raise exception 'This document is not awaiting approval'; end if;
  select * into a from assignments where review_id = p_review and user_id = auth.uid() and kind = 'approver';
  if not found then raise exception 'You are not an approver for this document'; end if;
  if a.status = 'submitted' then raise exception 'You have already made your decision'; end if;
  if p_outcome not in ('approved','rejected','returned') then raise exception 'Choose a decision'; end if;
  if p_outcome <> 'approved' and length(trim(coalesce(p_note,''))) = 0 then
    raise exception 'Please give a reason'; end if;
  update assignments set status = 'submitted', outcome = p_outcome, note = coalesce(p_note,''), decided_at = now()
    where id = a.id;
  select * into d from documents where id = r.document_id;
  perform log_activity(d.id, 'Decision: ' || case p_outcome when 'returned' then 'returned for changes' else p_outcome end);
  perform notify(d.owner_id, d.id, 'A decision was recorded for "' || d.title || '"');
  if p_outcome = 'rejected' then final := 'rejected';
  elsif p_outcome = 'returned' then final := 'changes_requested';
  elsif not exists (select 1 from assignments where review_id = p_review and kind = 'approver' and status <> 'submitted')
    then final := 'approved';
  end if;
  if final is not null then
    update reviews set status = 'completed' where id = p_review;
    update documents set status = final where id = d.id;
  end if;
end $$;

create function public.close_review(p_review uuid)
returns void language plpgsql security definer set search_path = public as $$
declare doc uuid;
begin
  update reviews r set status = 'closed', closed_at = now() from documents d
    where r.id = p_review and d.id = r.document_id and d.owner_id = auth.uid() and r.status = 'completed'
    returning d.id into doc;
  if doc is null then raise exception 'Only the owner can close a completed review'; end if;
  perform log_activity(doc, 'Review process closed');
end $$;

create function public.add_comment(p_review uuid, p_body text, p_parent uuid, p_page int, p_quote text, p_rects jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare r reviews; d documents; parent comments;
begin
  select * into r from reviews where id = p_review;
  if r.id is null or not can_view(r.document_id) then raise exception 'You do not have access'; end if;
  if r.status not in ('open','awaiting_approval') then raise exception 'This review is finished'; end if;
  select * into d from documents where id = r.document_id;
  if p_parent is not null then
    select * into parent from comments where id = p_parent and review_id = p_review and parent_id is null;
    if not found then raise exception 'Comment not found'; end if;
  end if;
  insert into comments (document_id, review_id, version, parent_id, author_id, page, quote, rects, body)
    values (d.id, r.id, r.version, p_parent, auth.uid(), p_page, p_quote, p_rects, trim(p_body));
  perform log_activity(d.id, case when p_parent is null then 'Comment added' else 'Comment replied to' end);
  if p_parent is null then
    perform notify(d.owner_id, d.id, 'New comment on "' || d.title || '"');
  else
    perform notify(parent.author_id, d.id, 'New reply to your comment on "' || d.title || '"');
  end if;
end $$;

-- The comment's author or the document owner can resolve it.
create function public.resolve_comment(p_comment uuid)
returns void language plpgsql security definer set search_path = public as $$
declare c comments; d documents;
begin
  select * into c from comments where id = p_comment and parent_id is null;
  select * into d from documents where id = c.document_id;
  if c.id is null or auth.uid() not in (c.author_id, d.owner_id) then
    raise exception 'Only the comment author or document owner can resolve this'; end if;
  update comments set resolved_at = now(), resolved_by = auth.uid() where id = p_comment and resolved_at is null;
  perform log_activity(d.id, 'Comment resolved');
  perform notify(c.author_id, d.id, 'Your comment on "' || d.title || '" was resolved');
end $$;

create function public.mark_notifications_read() returns void
language sql security definer set search_path = public as $$
  update notifications set read_at = now() where user_id = auth.uid() and read_at is null;
$$;

create function public.update_my_name(p_name text) returns void
language sql security definer set search_path = public as $$
  update profiles set full_name = trim(p_name) where id = auth.uid() and length(trim(p_name)) > 0;
$$;

-- Only signed-in users may run the workflow; helpers are private.
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function
  can_view(uuid), create_document(text,text,text,text,text), add_version(uuid,text,text),
  initiate_review(uuid,text,date,text,uuid[],uuid[]), start_review(uuid), submit_review(uuid,text,text),
  decide(uuid,text,text), close_review(uuid), add_comment(uuid,text,uuid,int,text,jsonb),
  resolve_comment(uuid), mark_notifications_read(), update_my_name(text)
to authenticated;

-- ---------- private file storage (PDF only, 20 MB) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('documents', 'documents', false, 20971520, array['application/pdf']);

create policy "analyst uploads own files" on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text
    and exists (select 1 from public.profiles where id = auth.uid() and role = 'analyst'));

create policy "participants read files" on storage.objects for select to authenticated
  using (bucket_id = 'documents' and exists (
    select 1 from public.document_versions v where v.file_path = name and public.can_view(v.document_id)));
