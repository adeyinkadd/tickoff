-- Give tasks that existed before ordering its own key, oldest first, so
-- reordering between them works. Keys follow the fractional-indexing format.
WITH digits AS (
  SELECT '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'::text AS d
), ranked AS (
  SELECT id, (row_number() OVER (PARTITION BY list_id ORDER BY created_at, id) - 1)::int AS k
    FROM items
)
UPDATE items i
   SET position = CASE
         WHEN r.k < 62 THEN 'a' || substr(d.d, r.k + 1, 1)
         ELSE 'b' || substr(d.d, r.k / 62 + 1, 1) || substr(d.d, r.k % 62 + 1, 1)
       END
  FROM ranked r, digits d
 WHERE i.id = r.id;
