-- Search Link Core · Taxonomía unificada con Categoría + Subcategoría
-- Agrega soporte nativo de `subcategoria` en productos y trabajos de edición,
-- y actualiza `search_link_core_resolve` para exponer y filtrar por categoría y subcategoría.

ALTER TABLE public.servicio_productos
  ADD COLUMN IF NOT EXISTS subcategoria text NOT NULL DEFAULT 'General';

-- Migra registros históricos que usaban el formato "Categoría · Subcategoría"
UPDATE public.servicio_productos
SET
  categoria = btrim(split_part(categoria, '·', 1)),
  subcategoria = COALESCE(NULLIF(btrim(split_part(categoria, '·', 2)), ''), subcategoria)
WHERE categoria LIKE '%·%'
  AND btrim(split_part(categoria, '·', 1)) <> '';

ALTER TABLE public.servicio_edicion_trabajos
  ADD COLUMN IF NOT EXISTS mapped_subcategoria text NULL;

CREATE INDEX IF NOT EXISTS idx_servicio_productos_servicio_cat_sub
  ON public.servicio_productos (servicio_id, categoria, subcategoria);

CREATE OR REPLACE FUNCTION public._search_link_fold_text(p_text text)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT regexp_replace(
    btrim(
      translate(
        lower(coalesce(p_text, '')),
        'áàäâãéèëêíìïîóòöôõúùüûñç',
        'aaaaaeeeeiiiiooooouuuunc'
      )
    ),
    '\s+',
    ' ',
    'g'
  );
$$;

DROP FUNCTION IF EXISTS public.search_link_core_resolve(text, text, text, text, integer, integer);
DROP FUNCTION IF EXISTS public.search_link_core_resolve(text, text, text, text, integer, integer, text);

CREATE OR REPLACE FUNCTION public.search_link_core_resolve(
  p_key_hash text,
  p_slug text DEFAULT NULL::text,
  p_query text DEFAULT NULL::text,
  p_categoria text DEFAULT NULL::text,
  p_limit integer DEFAULT 50,
  p_offset integer DEFAULT 0,
  p_subcategoria text DEFAULT NULL::text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
declare
  v_match record;
  v_org record;
  v_limit integer;
  v_offset integer;
  v_query text;
  v_categoria text;
  v_subcategoria text;
  v_query_fold text;
  v_categoria_fold text;
  v_categoria_stem text;
  v_subcategoria_fold text;
  v_subcategoria_stem text;
  v_total integer;
  v_categorias jsonb;
  v_subcategorias jsonb;
  v_productos jsonb;
begin
  select
    k.id as key_id,
    k.is_active as key_active,
    s.id as servicio_id,
    s.user_id,
    s.organizacion_id,
    s.public_slug,
    s.nombre,
    s.source_type,
    s.source_url,
    s.is_active as servicio_active,
    s.created_at
  into v_match
  from public.servicio_api_keys k
  join public.servicios s on s.id = k.servicio_id
  where k.key_hash = btrim(coalesce(p_key_hash, ''))
    and (p_slug is null or btrim(p_slug) = '' or s.public_slug = btrim(p_slug))
  order by k.created_at desc
  limit 1;

  if not found then
    return jsonb_build_object(
      'status', 401,
      'error', 'API Key inválida o servicio no encontrado.'
    );
  end if;

  if not v_match.key_active then
    return jsonb_build_object(
      'status', 401,
      'error', 'Esta API Key fue revocada o reemplazada.'
    );
  end if;

  if not v_match.servicio_active then
    return jsonb_build_object(
      'status', 403,
      'error', 'El servicio está pausado temporalmente por su propietario.'
    );
  end if;

  update public.servicio_api_keys
  set requests_count = requests_count + 1,
      last_used_at = now()
  where id = v_match.key_id;

  select o.nombre, o.logo_url
  into v_org
  from public.organizacion o
  where (v_match.organizacion_id is not null and o.id = v_match.organizacion_id)
     or o.user_id = v_match.user_id
  limit 1;

  v_limit := least(greatest(coalesce(p_limit, 50), 1), 100);
  v_offset := greatest(coalesce(p_offset, 0), 0);
  v_query := nullif(btrim(coalesce(p_query, '')), '');
  v_categoria := nullif(btrim(coalesce(p_categoria, '')), '');
  v_subcategoria := nullif(btrim(coalesce(p_subcategoria, '')), '');

  v_query_fold := nullif(public._search_link_fold_text(v_query), '');
  v_categoria_fold := nullif(public._search_link_fold_text(v_categoria), '');
  v_categoria_stem := case
    when v_categoria_fold is null then null
    when length(v_categoria_fold) >= 5 and right(v_categoria_fold, 2) = 'es' then left(v_categoria_fold, length(v_categoria_fold) - 2)
    when length(v_categoria_fold) >= 4 and right(v_categoria_fold, 1) = 's' then left(v_categoria_fold, length(v_categoria_fold) - 1)
    else v_categoria_fold
  end;

  v_subcategoria_fold := nullif(public._search_link_fold_text(v_subcategoria), '');
  v_subcategoria_stem := case
    when v_subcategoria_fold is null then null
    when length(v_subcategoria_fold) >= 5 and right(v_subcategoria_fold, 2) = 'es' then left(v_subcategoria_fold, length(v_subcategoria_fold) - 2)
    when length(v_subcategoria_fold) >= 4 and right(v_subcategoria_fold, 1) = 's' then left(v_subcategoria_fold, length(v_subcategoria_fold) - 1)
    else v_subcategoria_fold
  end;

  select coalesce(jsonb_agg(cat order by cat), '[]'::jsonb)
  into v_categorias
  from (
    select distinct btrim(sp.categoria) as cat
    from public.servicio_productos sp
    where sp.servicio_id = v_match.servicio_id
      and btrim(coalesce(sp.categoria, '')) <> ''
  ) cats;

  select coalesce(jsonb_agg(subcat order by subcat), '[]'::jsonb)
  into v_subcategorias
  from (
    select distinct btrim(sp.subcategoria) as subcat
    from public.servicio_productos sp
    where sp.servicio_id = v_match.servicio_id
      and btrim(coalesce(sp.subcategoria, '')) <> ''
      and (
        v_categoria_fold is null
        or public._search_link_fold_text(sp.categoria) like '%' || v_categoria_fold || '%'
        or (v_categoria_stem is not null and public._search_link_fold_text(sp.categoria) like '%' || v_categoria_stem || '%')
      )
  ) subcats;

  select count(*)::integer
  into v_total
  from public.servicio_productos sp
  where sp.servicio_id = v_match.servicio_id
    and (
      v_query_fold is null
      or public._search_link_fold_text(sp.nombre) like '%' || v_query_fold || '%'
      or public._search_link_fold_text(sp.categoria) like '%' || v_query_fold || '%'
      or public._search_link_fold_text(sp.subcategoria) like '%' || v_query_fold || '%'
      or public._search_link_fold_text(sp.descripcion) like '%' || v_query_fold || '%'
    )
    and (
      v_categoria_fold is null
      or public._search_link_fold_text(sp.categoria) like '%' || v_categoria_fold || '%'
      or (v_categoria_stem is not null and public._search_link_fold_text(sp.categoria) like '%' || v_categoria_stem || '%')
    )
    and (
      v_subcategoria_fold is null
      or public._search_link_fold_text(sp.subcategoria) like '%' || v_subcategoria_fold || '%'
      or (v_subcategoria_stem is not null and public._search_link_fold_text(sp.subcategoria) like '%' || v_subcategoria_stem || '%')
    );

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', p.id,
        'nombre', p.nombre,
        'categoria', p.categoria,
        'subcategoria', coalesce(nullif(btrim(p.subcategoria), ''), 'General'),
        'descripcion', p.descripcion,
        'imagen_url', p.image_url,
        'url', p.image_url,
        'ahorro_porcentaje', p.saved_percent
      )
      order by p.position asc, p.created_at asc
    ),
    '[]'::jsonb
  )
  into v_productos
  from (
    select sp.*
    from public.servicio_productos sp
    where sp.servicio_id = v_match.servicio_id
      and (
        v_query_fold is null
        or public._search_link_fold_text(sp.nombre) like '%' || v_query_fold || '%'
        or public._search_link_fold_text(sp.categoria) like '%' || v_query_fold || '%'
        or public._search_link_fold_text(sp.subcategoria) like '%' || v_query_fold || '%'
        or public._search_link_fold_text(sp.descripcion) like '%' || v_query_fold || '%'
      )
      and (
        v_categoria_fold is null
        or public._search_link_fold_text(sp.categoria) like '%' || v_categoria_fold || '%'
        or (v_categoria_stem is not null and public._search_link_fold_text(sp.categoria) like '%' || v_categoria_stem || '%')
      )
      and (
        v_subcategoria_fold is null
        or public._search_link_fold_text(sp.subcategoria) like '%' || v_subcategoria_fold || '%'
        or (v_subcategoria_stem is not null and public._search_link_fold_text(sp.subcategoria) like '%' || v_subcategoria_stem || '%')
      )
    order by sp.position asc, sp.created_at asc
    limit v_limit
    offset v_offset
  ) p;

  return jsonb_build_object(
    'system', 'Search Link Core',
    'version', '1.0',
    'organizacion', jsonb_build_object(
      'nombre', coalesce(v_org.nombre, 'Sin nombre'),
      'logo_url', v_org.logo_url
    ),
    'servicio', jsonb_build_object(
      'id', v_match.servicio_id,
      'slug', v_match.public_slug,
      'nombre', v_match.nombre,
      'origen', v_match.source_type,
      'origen_url', v_match.source_url,
      'creado_en', v_match.created_at
    ),
    'filtros', jsonb_build_object(
      'q', v_query,
      'categoria', v_categoria,
      'subcategoria', v_subcategoria,
      'categorias_disponibles', v_categorias,
      'subcategorias_disponibles', v_subcategorias
    ),
    'paginacion', jsonb_build_object(
      'total', v_total,
      'devueltos', jsonb_array_length(v_productos),
      'limit', v_limit,
      'offset', v_offset
    ),
    'total_productos', v_total,
    'productos', v_productos
  );
end;
$function$;

REVOKE ALL ON FUNCTION public.search_link_core_resolve(text, text, text, text, integer, integer, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.search_link_core_resolve(text, text, text, text, integer, integer, text) TO service_role;
