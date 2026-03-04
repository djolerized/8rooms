-- Add slug column to company_profiles
ALTER TABLE company_profiles
  ADD COLUMN IF NOT EXISTS slug varchar(200) UNIQUE;

-- Generate slugs for existing rows from company_name
UPDATE company_profiles
SET slug = LOWER(
  REGEXP_REPLACE(
    REGEXP_REPLACE(
      TRANSLATE(company_name, 'čćžšđČĆŽŠĐ', 'cczsdCCZSD'),
      '[^a-zA-Z0-9\s-]', '', 'g'
    ),
    '\s+', '-', 'g'
  )
)
WHERE slug IS NULL;

-- Make slug NOT NULL after populating
ALTER TABLE company_profiles
  ALTER COLUMN slug SET NOT NULL;
