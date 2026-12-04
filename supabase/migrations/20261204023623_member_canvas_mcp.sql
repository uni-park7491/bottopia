-- Member cloud graphs and project-scoped MCP credentials. No provider secrets/media.
create table public.boto_canvas_projects (
  user_id uuid not null references auth.users(id) on delete cascade,
  id uuid not null,
  revision uuid not null default gen_random_uuid(),
  enable_era uuid not null default gen_random_uuid(),
  title text not null check (char_length(title)<=160),
  graph jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key(user_id,id),
  check ((deleted_at is null and graph is not null) or (deleted_at is not null and graph is null)),
  check (graph is null or (jsonb_typeof(graph)='object' and graph->>'id'=id::text and graph->>'format'='bottopia-canvas-v1' and octet_length(graph::text)<=4194304))
);
create index boto_canvas_projects_owner_updated on public.boto_canvas_projects(user_id,updated_at desc);
create table public.boto_canvas_mcp_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  project_id uuid not null,
  project_era uuid not null,
  token_hash text not null unique check (token_hash ~ '^[a-f0-9]{64}$'),
  label text not null check (char_length(label) between 1 and 80),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now()+interval '30 days'),
  revoked_at timestamptz,
  foreign key(user_id,project_id) references public.boto_canvas_projects(user_id,id) on delete cascade,
  check (expires_at>created_at)
);
create index boto_canvas_mcp_connections_owner_project on public.boto_canvas_mcp_connections(user_id,project_id);
alter table public.boto_canvas_projects enable row level security;
alter table public.boto_canvas_mcp_connections enable row level security;
revoke all on public.boto_canvas_projects,public.boto_canvas_mcp_connections from public,anon,authenticated;
grant select,insert,update on public.boto_canvas_projects,public.boto_canvas_mcp_connections to service_role;

-- Every mutator serializes on the same owner/project lock, including disconnect,
-- restore, credential issue and revoke. A captured credential cannot win after revoke.
create function public.boto_canvas_read(p_user uuid,p_id uuid,p_era uuid default null,p_connection uuid default null)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare p public.boto_canvas_projects;
begin
  select * into p from public.boto_canvas_projects where user_id=p_user and id=p_id;
  if not found then return jsonb_build_object('code','not_found'); end if;
  if p_connection is not null and not exists(select 1 from public.boto_canvas_mcp_connections c where c.id=p_connection and c.user_id=p_user and c.project_id=p_id and c.project_era=p.enable_era and p_era=p.enable_era and c.revoked_at is null and c.expires_at>now()) then return jsonb_build_object('code','invalid_connection'); end if;
  if p.deleted_at is not null then return jsonb_build_object('code','project_deleted','revision',p.revision,'updatedAt',p.updated_at); end if;
  return jsonb_build_object('project',p.graph,'revision',p.revision,'updatedAt',p.updated_at);
end; $$;

create function public.boto_canvas_put(p_user uuid,p_id uuid,p_expected uuid,p_graph jsonb,p_restore boolean default false,p_era uuid default null,p_connection uuid default null)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare p public.boto_canvas_projects; v_now timestamptz:=clock_timestamp(); v_graph jsonb;
begin
  if p_user is null or p_id is null or jsonb_typeof(p_graph) is distinct from 'object' or p_graph->>'id' is distinct from p_id::text or p_graph->>'format' is distinct from 'bottopia-canvas-v1' or octet_length(p_graph::text)>4194304 then return jsonb_build_object('code','invalid_project'); end if;
  perform pg_advisory_xact_lock(hashtextextended(p_user::text||':'||p_id::text,0));
  select * into p from public.boto_canvas_projects where user_id=p_user and id=p_id for update;
  if p_connection is not null and (p.id is null or p.deleted_at is not null or p_era is distinct from p.enable_era or not exists(select 1 from public.boto_canvas_mcp_connections c where c.id=p_connection and c.user_id=p_user and c.project_id=p_id and c.project_era=p.enable_era and c.revoked_at is null and c.expires_at>now())) then return jsonb_build_object('code','invalid_connection'); end if;
  if p.id is null then
    if p_expected is not null or p_restore or p_connection is not null then return jsonb_build_object('code','not_found'); end if;
  else
    if p.deleted_at is not null and not p_restore then return jsonb_build_object('code','project_deleted','revision',p.revision,'updatedAt',p.updated_at); end if;
    if p_expected is distinct from p.revision then return jsonb_build_object('code','version_conflict','revision',p.revision,'updatedAt',p.updated_at); end if;
    if p_restore and p.deleted_at is null then return jsonb_build_object('code','invalid_restore'); end if;
  end if;
  v_graph:=jsonb_set(p_graph,'{updatedAt}',to_jsonb(to_char(v_now at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')));
  if p.id is null then
    insert into public.boto_canvas_projects(user_id,id,title,graph,updated_at) values(p_user,p_id,v_graph->>'title',v_graph,v_now) returning * into p;
  else
    if p_restore then
      update public.boto_canvas_mcp_connections set revoked_at=coalesce(revoked_at,v_now) where user_id=p_user and project_id=p_id;
    end if;
    update public.boto_canvas_projects set title=v_graph->>'title',graph=v_graph,revision=gen_random_uuid(),enable_era=case when p_restore then gen_random_uuid() else enable_era end,deleted_at=null,updated_at=v_now where user_id=p_user and id=p_id returning * into p;
  end if;
  return jsonb_build_object('project',p.graph,'revision',p.revision,'updatedAt',p.updated_at);
end; $$;

create function public.boto_canvas_delete(p_user uuid,p_id uuid,p_expected uuid)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare p public.boto_canvas_projects; v_now timestamptz:=clock_timestamp();
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user::text||':'||p_id::text,0));
  select * into p from public.boto_canvas_projects where user_id=p_user and id=p_id for update;
  if not found then return jsonb_build_object('code','not_found'); end if;
  if p_expected is distinct from p.revision then return jsonb_build_object('code','version_conflict','revision',p.revision,'updatedAt',p.updated_at); end if;
  if p.deleted_at is null then
    update public.boto_canvas_projects set graph=null,title='',deleted_at=v_now,updated_at=v_now,revision=gen_random_uuid(),enable_era=gen_random_uuid() where user_id=p_user and id=p_id returning * into p;
  end if;
  update public.boto_canvas_mcp_connections set revoked_at=coalesce(revoked_at,v_now) where user_id=p_user and project_id=p_id;
  return jsonb_build_object('deleted',true,'revision',p.revision,'updatedAt',p.updated_at);
end; $$;

create function public.boto_canvas_connection_issue(p_user uuid,p_project uuid,p_hash text,p_label text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare p public.boto_canvas_projects; c public.boto_canvas_mcp_connections;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user::text||':'||p_project::text,0));
  select * into p from public.boto_canvas_projects where user_id=p_user and id=p_project and deleted_at is null for update;
  if not found then return jsonb_build_object('code','not_found'); end if;
  if (select count(*) from public.boto_canvas_mcp_connections where user_id=p_user and project_id=p_project and revoked_at is null and expires_at>now())>=10 then return jsonb_build_object('code','connection_limit'); end if;
  insert into public.boto_canvas_mcp_connections(user_id,project_id,project_era,token_hash,label) values(p_user,p_project,p.enable_era,p_hash,p_label) returning * into c;
  return jsonb_build_object('id',c.id,'projectId',c.project_id,'label',c.label,'createdAt',c.created_at,'expiresAt',c.expires_at,'revokedAt',c.revoked_at);
end; $$;

create function public.boto_canvas_connection_revoke(p_user uuid,p_id uuid)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare c public.boto_canvas_mcp_connections;
begin
  select * into c from public.boto_canvas_mcp_connections where user_id=p_user and id=p_id;
  if not found then return jsonb_build_object('code','not_found'); end if;
  perform pg_advisory_xact_lock(hashtextextended(p_user::text||':'||c.project_id::text,0));
  update public.boto_canvas_mcp_connections set revoked_at=coalesce(revoked_at,clock_timestamp()) where user_id=p_user and id=p_id;
  return jsonb_build_object('revoked',true);
end; $$;

create function public.boto_canvas_connection_auth(p_hash text)
returns jsonb language sql stable security invoker set search_path='' as $$
  select jsonb_build_object('userId',c.user_id,'projectId',c.project_id,'connectionId',c.id,'era',c.project_era)
  from public.boto_canvas_mcp_connections c join public.boto_canvas_projects p on p.user_id=c.user_id and p.id=c.project_id and p.enable_era=c.project_era
  where c.token_hash=p_hash and c.revoked_at is null and c.expires_at>now() and p.deleted_at is null;
$$;

revoke execute on function public.boto_canvas_read(uuid,uuid,uuid,uuid),public.boto_canvas_put(uuid,uuid,uuid,jsonb,boolean,uuid,uuid),public.boto_canvas_delete(uuid,uuid,uuid),public.boto_canvas_connection_issue(uuid,uuid,text,text),public.boto_canvas_connection_revoke(uuid,uuid),public.boto_canvas_connection_auth(text) from public,anon,authenticated;
grant execute on function public.boto_canvas_read(uuid,uuid,uuid,uuid),public.boto_canvas_put(uuid,uuid,uuid,jsonb,boolean,uuid,uuid),public.boto_canvas_delete(uuid,uuid,uuid),public.boto_canvas_connection_issue(uuid,uuid,text,text),public.boto_canvas_connection_revoke(uuid,uuid),public.boto_canvas_connection_auth(text) to service_role;
