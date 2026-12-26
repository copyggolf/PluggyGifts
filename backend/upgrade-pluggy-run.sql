-- Mission 04 · Pluggy Run. Apply after upgrade-instant-play.sql and upgrade-display-storage.sql.
-- Transactional; no existing stats, coupon settings, coupon claims or competition data changed.
begin;
do $$ begin
 if to_regprocedure('public.pluggy_result_v8(uuid,uuid,uuid,text,text,integer,jsonb,boolean)') is null
 or not exists(select 1 from information_schema.columns where table_schema='public' and table_name='pluggy_results' and column_name='name_confirmed')
 then raise exception 'Apply existing instant-play migration first';end if;
end $$;
insert into public.pluggy_games(id,name,rounds,score_target,round_min,round_max,min_seconds,enabled)
values('run','Pluggy Run',1,20000,'[0]'::jsonb,'[20000]'::jsonb,34,true)
on conflict(id) do nothing;
create or replace function public.pluggy_result_v7(p_run uuid,p_visit uuid,p_secret uuid,p_name text,p_game text,p_score integer,p_rounds jsonb,p_public boolean default true) returns jsonb language plpgsql security definer set search_path='' as $$
declare reward integer; penalty integer; r public.pluggy_runs; n integer; total integer=0; count_rounds integer; possible integer; step integer; seconds_min integer; eligible boolean;
begin
 if not exists(select 1 from public.pluggy_visits where id=p_visit and secret=p_secret) then raise exception 'Invalid visit';end if;
 if exists(select 1 from public.pluggy_results where id=p_run and visit_id=p_visit) then return (select jsonb_build_object('ranked',rank_public,'points',score,'run',id) from public.pluggy_results where id=p_run and visit_id=p_visit);end if;
 select * into r from public.pluggy_runs where id=p_run and visit_id=p_visit and game=p_game and rules_version=6 for update;
 if exists(select 1 from public.pluggy_results where id=p_run and visit_id=p_visit) then return (select jsonb_build_object('ranked',rank_public,'points',score,'run',id) from public.pluggy_results where id=p_run and visit_id=p_visit);end if;
 if p_game='catch' then count_rounds=1;seconds_min=24;step=case r.mode when 'easy' then 5 when 'hard' then 20 else 10 end;possible=case r.mode when 'easy' then 820 when 'hard' then 4460 else 1900 end;
 elsif p_game='buster' then count_rounds=1;seconds_min=24;step=50;possible=case r.mode when 'easy' then 1500 when 'hard' then 9900 else 4600 end;
 elsif p_game='shuffle' then count_rounds=2;seconds_min=12;step=100;possible=case r.mode when 'easy' then 600 when 'hard' then 1600 else 1000 end;
 elsif p_game='run' then count_rounds=1;seconds_min=34;step=50;possible=20000;
 else raise exception 'Invalid result';end if;
 if r.id is null or not exists(select 1 from public.pluggy_games where id=p_game and enabled) or p_name is null or length(trim(p_name)) not between 1 and 30 or jsonb_typeof(p_rounds) is distinct from 'array' or jsonb_array_length(p_rounds)<>count_rounds or p_score is null or p_score<0 or p_score>possible then raise exception 'Invalid result';end if;
 for i in 0..count_rounds-1 loop
  if jsonb_typeof(p_rounds->i) is distinct from 'number' or (p_rounds->>i)!~'^-?[0-9]+$' then raise exception 'Invalid round';end if;n=(p_rounds->>i)::integer;
  if p_game='shuffle' then reward=case r.mode when 'easy' then 300 when 'hard' then 800 else 500 end;penalty=case r.mode when 'easy' then 100 when 'hard' then 300 else 200 end; if n<>reward and n<>greatest(0,total-penalty)-total then raise exception 'Invalid round score';end if;
  elsif n<0 or n>possible or n%(case when p_game='buster' then case r.mode when 'easy' then 50 when 'hard' then 150 else 100 end else step end)<>0 then raise exception 'Score outside game limits';end if;
  total=total+n;if total<0 then raise exception 'Score outside game limits';end if;
 end loop;
 if total<>p_score then raise exception 'Score mismatch';end if;
 eligible=coalesce(p_public,false) and now()>=r.started_at+make_interval(secs=>seconds_min) and exists(select 1 from public.pluggy_seasons where id=r.season_id and ended_at is null);
 insert into public.pluggy_results(id,visit_id,nickname,game,score,rounds,rank_public,normalized,rank_version,mode,season_id) values(p_run,p_visit,trim(p_name),p_game,p_score,p_rounds,eligible,p_score,6,r.mode,r.season_id);
 update public.pluggy_runs set completed_at=now() where id=p_run;
 return jsonb_build_object('ranked',eligible,'points',p_score,'run',p_run);
end;$$;

create or replace function public.pluggy_validate_display(p_doc jsonb) returns void language plpgsql set search_path='' as $$
declare k text; v jsonb; txt text;
begin
 if jsonb_typeof(p_doc) is distinct from 'object' or octet_length(p_doc::text)>250000 then raise exception 'Invalid display document';end if;
 for k,v in select * from jsonb_each(p_doc) loop
  if k not in ('brand.name','brand.tagline','brand.icon','home.banner','home.eyebrow','home.intro','home.nameLabel','home.namePlaceholder','home.startButton','home.missionHeading','home.missionKicker','home.missionSubtitle','home.playButton','home.pill1','home.pill2','game.catch.name','game.catch.thai','game.catch.desc','game.catch.cover','game.catch.background','game.catch.steps','game.catch.rules','game.buster.name','game.buster.thai','game.buster.desc','game.buster.cover','game.buster.background','game.buster.steps','game.buster.rules','game.shuffle.name','game.shuffle.thai','game.shuffle.desc','game.shuffle.cover','game.shuffle.background','game.shuffle.steps','game.shuffle.rules','game.run.name','game.run.thai','game.run.desc','game.run.cover','game.run.background','game.run.steps','game.run.rules','mascot.catcher','mascot.hammer','mascot.guide','mascot.celebrate','mascot.appLogo','campaign.title','campaign.tagline','campaign.dates','campaign.image','campaign.url','campaign.button','campaign.hint','result.heading','result.high','result.good','result.encourage','result.shop','result.again','result.save','result.home','theme.background','theme.accent','theme.panel','theme.coverFit','theme.coverPosition','theme.bgShade') or jsonb_typeof(v) is distinct from 'string' or length(v#>>'{}')>4000 then raise exception 'Invalid display field: %',k;end if;txt=v#>>'{}';
  if k in ('brand.icon','home.banner','mascot.catcher','mascot.hammer','mascot.guide','mascot.celebrate','mascot.appLogo','campaign.image') or k~'^game\.[a-z]+\.(cover|background)$' then
   if txt<>'' and not ((txt~'^assets/[a-zA-Z0-9_./ -]+(\?v=[a-zA-Z0-9_.-]+)?$' and strpos(txt,'..')=0) or txt~'^https://idevduwmcbphzsoomihn\.supabase\.co/storage/v1/object/public/pluggy-display/[a-zA-Z0-9_./-]+$' or txt~'^https://copyggolf\.github\.io/PluggyGifts/assets/[a-zA-Z0-9_./-]+$') then raise exception 'Invalid display image';end if;
  elsif k in ('theme.background','theme.panel','theme.accent') and txt!~'^#[0-9a-fA-F]{6}$' then raise exception 'Invalid display color';
  elsif k='theme.coverFit' and txt not in ('contain','cover') then raise exception 'Invalid display fit';
  elsif k='theme.coverPosition' and txt not in ('top','center','bottom') then raise exception 'Invalid display position';
  elsif k='theme.bgShade' then if txt!~'^[0-9]{1,2}$' or txt::integer>80 then raise exception 'Invalid display shade';end if;
  elsif k='campaign.url' and txt!~'^https://([a-zA-Z0-9-]+\.)*powerbuy\.co\.th(/[^[:space:]]*)?$' then raise exception 'Invalid campaign URL';end if;
 end loop;
end;$$;

create or replace function public.pluggy_name_result(p_run uuid,p_visit uuid,p_secret uuid,p_name text) returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.pluggy_results; g public.pluggy_runs; eligible boolean;
begin
 if not exists(select 1 from public.pluggy_visits where id=p_visit and secret=p_secret) then raise exception 'Invalid visit';end if;
 if p_name is null or length(trim(p_name)) not between 1 and 30 then raise exception 'Invalid name';end if;
 select * into g from public.pluggy_runs where id=p_run and visit_id=p_visit for update;
 select * into r from public.pluggy_results where id=p_run and visit_id=p_visit for update;
 if r.id is null or g.completed_at is null then raise exception 'Result not saved';end if;
 if r.name_confirmed then
  if r.nickname<>trim(p_name) then raise exception 'Name already confirmed';end if;
  return jsonb_build_object('ranked',r.rank_public,'run',p_run);
 end if;
 -- Use the original completion time, never the later name submission time.
 eligible=g.completed_at>=g.started_at+make_interval(secs=>case when g.game='shuffle' then 12 when g.game='run' then 34 else 24 end) and exists(select 1 from public.pluggy_seasons where id=g.season_id and ended_at is null);
 update public.pluggy_results set nickname=trim(p_name),name_confirmed=true,rank_public=eligible where id=p_run and visit_id=p_visit;
 update public.pluggy_visits set nickname=trim(p_name) where id=p_visit;
 return jsonb_build_object('ranked',eligible,'run',p_run);
end;$$;

create or replace function public.pluggy_coupon_claim(p_run uuid,p_visit uuid,p_secret uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare s public.pluggy_coupon_settings;v public.pluggy_coupon_versions;r public.pluggy_runs;me uuid;last_mine integer;last_global integer;choices integer[];selected integer;
begin
 select visitor_id into me from public.pluggy_visits where id=p_visit and secret=p_secret;if me is null then raise exception 'Invalid visit';end if;
 select * into r from public.pluggy_runs where id=p_run and visit_id=p_visit;
 if r.id is null then return jsonb_build_object('pending',true);end if;
 if not exists(select 1 from public.pluggy_results where id=p_run and visit_id=p_visit) then return jsonb_build_object('pending',true);end if;
 if not exists(select 1 from public.pluggy_results where id=p_run and visit_id=p_visit and name_confirmed) then return jsonb_build_object('name_required',true);end if;
 if r.completed_at is null or r.completed_at<r.started_at+make_interval(secs=>case when r.game='shuffle' then 12 when r.game='run' then 34 else 24 end) then return null;end if;
 -- Lock settings serializes rotation and prevents double assignment during simultaneous retries.
 select * into s from public.pluggy_coupon_settings where id for update;if not s.enabled then return null;end if;
 select ver.* into v from public.pluggy_coupon_claims c join public.pluggy_coupon_versions ver on ver.id=c.version_id where c.run_id=p_run and c.visit_id=p_visit;
 if v.id is not null then
  if (v.body->>'ends_at') is not null and (v.body->>'ends_at')::timestamptz<=now() then return null;end if;
  return (v.body-'enabled'-'starts_at')||jsonb_build_object('slot',v.slot,'image',coalesce((select image from public.pluggy_coupon_assets where id=v.image_id),''));
 end if;
 if r.completed_at<now()-interval '24 hours' then return null;end if;
 select array_agg(sl.slot order by sl.slot) into choices from public.pluggy_coupon_slots sl join public.pluggy_coupon_versions ver on ver.id=sl.version_id where (ver.body->>'enabled')::boolean and ((ver.body->>'starts_at') is null or (ver.body->>'starts_at')::timestamptz<=now()) and ((ver.body->>'ends_at') is null or (ver.body->>'ends_at')::timestamptz>now());
 if choices is null then return null;end if;
 select ver.slot into last_mine from public.pluggy_coupon_claims c join public.pluggy_visits vi on vi.id=c.visit_id join public.pluggy_coupon_versions ver on ver.id=c.version_id where vi.visitor_id=me order by c.created_at desc,c.run_id desc limit 1;
 if s.distribution='fixed' then if not s.fixed_slot=any(choices) then return null;end if;selected=s.fixed_slot;
 else
  if array_length(choices,1)>1 and last_mine=any(choices) then choices=array_remove(choices,last_mine);end if;
  if s.distribution='round_robin' then select x into selected from unnest(choices)x where x>s.cursor order by x limit 1;if selected is null then selected=choices[1];end if;
  else
   if array_length(choices,1)>1 and s.cursor=any(choices) then choices=array_remove(choices,s.cursor);end if;
   selected=choices[1+floor(random()*array_length(choices,1))::integer];
  end if;
 end if;
 select ver.* into v from public.pluggy_coupon_slots sl join public.pluggy_coupon_versions ver on ver.id=sl.version_id where sl.slot=selected;
 insert into public.pluggy_coupon_claims(run_id,visit_id,version_id) values(p_run,p_visit,v.id);
 update public.pluggy_coupon_settings set cursor=selected where id;
 return (v.body-'enabled'-'starts_at')||jsonb_build_object('slot',v.slot,'image',coalesce((select image from public.pluggy_coupon_assets where id=v.image_id),''));
end;$$;
create or replace function public.pluggy_run_ready() returns boolean language sql stable security definer set search_path='' as $$
select exists(select 1 from public.pluggy_games where id='run' and enabled);
$$;
revoke all on function public.pluggy_run_ready() from public;
grant execute on function public.pluggy_run_ready() to anon,authenticated;
commit;
