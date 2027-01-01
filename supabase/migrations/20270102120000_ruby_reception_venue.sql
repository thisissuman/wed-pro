-- Extend the existing snapshot readiness checks for an optional separate reception venue.
create or replace function public.invitation_publish_issues(p_content jsonb) returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  -- invitation_document takes templateId from the persisted row.
  v_ruby boolean := coalesce(p_content ->> 'templateId' = 'ruby-royale', false);
  v_issues jsonb := '[]'::jsonb;
  v_side text;
  v_date text;
  v_event jsonb;
  v_index integer;
  v_path text;
  v_has_location boolean := false;
  v_demo boolean := false;
  v_url record;
  v_step text;
  v_rsvp_type text;
  v_reception jsonb := p_content -> 'receptionVenue';
  v_reception_date text := p_content #>> '{couple,receptionDate}';
begin
  foreach v_side in array array['bride', 'groom'] loop
    if not public.invitation_real_text(p_content #>> array['couple', v_side, 'name']) then
      v_issues := v_issues || jsonb_build_array(jsonb_build_object('path', 'couple.' || v_side || '.name', 'step', 'wedding-details', 'message', 'Enter the ' || v_side || '''s real name.'));
    end if;
  end loop;
  v_date := coalesce(nullif(btrim(p_content #>> '{couple,weddingDate}'), ''), nullif(btrim(p_content #>> '{events,0,date}'), ''), left(p_content #>> '{countdown,targetDate}', 10));
  if not public.invitation_calendar_date(v_date) then
    v_issues := v_issues || '[{"path":"couple.weddingDate","step":"wedding-details","message":"Enter a real calendar date for the wedding."}]'::jsonb;
  end if;
  if not v_ruby then
    if jsonb_typeof(p_content -> 'events') is distinct from 'array' or p_content -> 'events' = '[]'::jsonb then
      v_issues := v_issues || '[{"path":"events","step":"events","message":"Add at least one celebration with its date, time, and venue."}]'::jsonb;
    else
      for v_event, v_index in select value, (ordinality - 1)::integer from jsonb_array_elements(p_content -> 'events') with ordinality loop
        v_path := 'events.' || v_index::text;
        if not public.invitation_real_text(v_event ->> 'title') then
          v_issues := v_issues || jsonb_build_array(jsonb_build_object('path', v_path || '.title', 'step', 'events', 'message', 'Add a title for this event.'));
        end if;
        if not public.invitation_calendar_date(v_event ->> 'date') then
          v_issues := v_issues || jsonb_build_array(jsonb_build_object('path', v_path || '.date', 'step', 'events', 'message', 'Enter a real calendar date for this event.'));
        end if;
        if coalesce(btrim(v_event ->> 'time'), '') !~* '^(([01]?\d|2[0-3]):[0-5]\d|(0?[1-9]|1[0-2]):[0-5]\d\s*[AP]M)$' then
          v_issues := v_issues || jsonb_build_array(jsonb_build_object('path', v_path || '.time', 'step', 'events', 'message', 'Use a time such as 19:00 or 7:00 PM.'));
        end if;
        if not public.invitation_real_text(v_event ->> 'venue') then
          v_issues := v_issues || jsonb_build_array(jsonb_build_object('path', v_path || '.venue', 'step', 'events', 'message', 'Add this event''s venue name.'));
        end if;
      end loop;
    end if;
  end if;
  if not public.invitation_real_text(p_content #>> '{venue,name}') then
    v_issues := v_issues || '[{"path":"venue.name","step":"venue","message":"Replace the sample venue name with your venue."}]'::jsonb;
  end if;
  v_has_location := public.invitation_real_text(p_content #>> '{venue,address}') or
    (coalesce(btrim(p_content #>> '{venue,googleMapLink}'), '') <> '' and public.invitation_safe_url(p_content #>> '{venue,googleMapLink}', false));
  if jsonb_typeof(p_content #> '{venue,coordinates,lat}') = 'number' and jsonb_typeof(p_content #> '{venue,coordinates,lng}') = 'number' then
    v_has_location := v_has_location or (abs((p_content #>> '{venue,coordinates,lat}')::numeric) <= 90 and abs((p_content #>> '{venue,coordinates,lng}')::numeric) <= 180);
  end if;
  if not coalesce(v_has_location, false) then
    v_issues := v_issues || '[{"path":"venue.address","step":"venue","message":"Add the venue address, a valid map link, or coordinates."}]'::jsonb;
  end if;
  if v_ruby and v_reception is not null and v_reception <> 'null'::jsonb then
    if not public.invitation_calendar_date(v_date) or not public.invitation_calendar_date(v_reception_date)
       or length(v_reception_date) <> 10 or v_reception_date < left(v_date, 10) then
      v_issues := v_issues || '[{"path":"couple.receptionDate","step":"wedding-details","message":"Set a valid reception date or switch back to the marriage venue."}]'::jsonb;
    end if;
    if not public.invitation_real_text(v_reception ->> 'name') then
      v_issues := v_issues || '[{"path":"receptionVenue.name","step":"venue","message":"Add the reception venue name."}]'::jsonb;
    end if;
    v_has_location := public.invitation_real_text(v_reception ->> 'address') or
      (coalesce(btrim(v_reception ->> 'googleMapLink'), '') <> '' and public.invitation_safe_url(v_reception ->> 'googleMapLink', false));
    if jsonb_typeof(v_reception #> '{coordinates,lat}') = 'number' and jsonb_typeof(v_reception #> '{coordinates,lng}') = 'number' then
      v_has_location := v_has_location or (abs((v_reception #>> '{coordinates,lat}')::numeric) <= 90 and abs((v_reception #>> '{coordinates,lng}')::numeric) <= 180);
    end if;
    if not coalesce(v_has_location, false) then
      v_issues := v_issues || '[{"path":"receptionVenue.address","step":"venue","message":"Add the reception address, a valid map link, or coordinates."}]'::jsonb;
    end if;
  end if;
  v_rsvp_type := p_content #>> '{rsvp,type}';
  -- Preserve the former form mode deliberately, matching normalizeRsvpData.
  if v_rsvp_type = 'form' then
    v_rsvp_type := case when coalesce(btrim(p_content #>> '{rsvp,formUrl}'), '') <> '' then 'link' else 'whatsapp' end;
  end if;
  if not v_ruby and (p_content #> '{sections,showRSVP}') is distinct from 'false'::jsonb then
    if v_rsvp_type = 'whatsapp' then
      if regexp_replace(coalesce(p_content #>> '{rsvp,whatsappNumber}', ''), '[\s-]', '', 'g') !~ '^\+?[0-9]{10,15}$' then
        v_issues := v_issues || '[{"path":"rsvp.whatsappNumber","step":"rsvp","message":"Add a WhatsApp number with country code (10–15 digits)."}]'::jsonb;
      end if;
    elsif v_rsvp_type is distinct from 'link' or coalesce(btrim(p_content #>> '{rsvp,formUrl}'), '') = '' or not public.invitation_safe_url(p_content #>> '{rsvp,formUrl}', false) then
      v_issues := v_issues || '[{"path":"rsvp.formUrl","step":"rsvp","message":"Add a valid HTTP or HTTPS RSVP link."}]'::jsonb;
    end if;
  end if;

  -- Inspect every consumed URL-bearing key, including hidden optional sections.
  for v_url in
    with recursive document(path, value) as (
      select array[]::text[], p_content
      union all
      select document.path || child.key, child.value from document
      cross join lateral (
        select key, value from jsonb_each(case when jsonb_typeof(document.value) = 'object' then document.value else '{}'::jsonb end)
        union all
        select (ordinality - 1)::text, value from jsonb_array_elements(case when jsonb_typeof(document.value) = 'array' then document.value else '[]'::jsonb end) with ordinality
      ) child
    ) select path, value from document where path[1] in ('couple', 'hero', 'music', 'venue', 'receptionVenue', 'rsvp', 'seo', 'events', 'gallery', 'story') and path[array_length(path, 1)] in
      ('photo', 'url', 'backgroundMedia', 'backgroundImage', 'ogImage', 'whatsappPreviewImage', 'googleMapLink', 'formUrl')
  loop
    if v_url.value <> 'null'::jsonb and (jsonb_typeof(v_url.value) <> 'string' or not public.invitation_safe_url(v_url.value #>> '{}', v_url.path[array_length(v_url.path, 1)] not in ('googleMapLink', 'formUrl'))) then
      v_step := case v_url.path[1] when 'receptionVenue' then 'venue' when 'couple' then 'wedding-details' when 'hero' then 'media' when 'music' then 'media' when 'seo' then 'share-preview' else v_url.path[1] end;
      v_issues := v_issues || jsonb_build_array(jsonb_build_object('path', array_to_string(v_url.path, '.'), 'step', v_step, 'message', 'Use a hosted HTTP/HTTPS URL; inline data and other protocols are unsupported.'));
    end if;
  end loop;
  if (p_content #> '{sections,showStory}') is distinct from 'false'::jsonb then
    select exists(select 1 from jsonb_array_elements(case when jsonb_typeof(p_content #> '{story,timeline}') = 'array' then p_content #> '{story,timeline}' else '[]'::jsonb end) e
      where btrim(e ->> 'description') in (
        'A chance encounter at a friend''s Holi celebration. One conversation that turned into hours.',
        'A quiet café, two nervous hearts, and a conversation that felt like it could last forever.',
        'Under a thousand fairy lights at her favourite rooftop, he asked the question that changed everything.'
      )) into v_demo;
  end if;
  select v_demo or exists(select 1 from jsonb_array_elements(case when jsonb_typeof(p_content #> '{gallery,images}') = 'array' then p_content #> '{gallery,images}' else '[]'::jsonb end) e
    where e ->> 'url' ~ 'images\.unsplash\.com/(photo-1583089892943-e02e5b017b6a|photo-1519741497674-611481863552|photo-1511285560929-80b456fea0bc|photo-1606216794074-735e91aa2c92|photo-1465495976277-4387d4b0b4c6|photo-1522673607200-164d1b6ce486)') into v_demo;
  if v_demo and (p_content -> 'demoContentAcknowledged') is distinct from 'true'::jsonb then
    v_issues := v_issues || '[{"path":"demoContentAcknowledged","step":"gallery","message":"Review the sample story/stock photos. Replace them, hide/remove them, or acknowledge their use."}]'::jsonb;
  end if;
  return v_issues;
end;
$$;

revoke all on function public.invitation_publish_issues(jsonb) from public, anon, authenticated;
