-- Add youtube_url column to listings
ALTER TABLE listings
ADD COLUMN IF NOT EXISTS youtube_url text DEFAULT NULL;
