-- Move Kvadovi (id=9) right after Motocikli (sort_order=1)
-- Shift existing categories 2-8 to 3-9, then set Kvadovi to 2

UPDATE categories SET sort_order = sort_order + 1 WHERE sort_order >= 2 AND id != 9;
UPDATE categories SET sort_order = 2 WHERE id = 9;
