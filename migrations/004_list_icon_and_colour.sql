ALTER TABLE lists
  ADD COLUMN IF NOT EXISTS icon text,
  ADD COLUMN IF NOT EXISTS color text NOT NULL DEFAULT 'green';

UPDATE lists l
   SET color = (ARRAY['green','blue','purple','pink','red','orange','teal','slate'])[((ranked.n - 1) % 8) + 1]
  FROM (SELECT id, row_number() OVER (PARTITION BY user_id ORDER BY created_at, id) AS n FROM lists) ranked
 WHERE ranked.id = l.id;
