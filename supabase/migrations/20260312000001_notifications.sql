-- ─── Notifications table ─────────────────────────────────────────────────────

CREATE TABLE notifications (
  id         serial       PRIMARY KEY,
  user_id    uuid         NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type       varchar(50)  NOT NULL,
  title      varchar(200) NOT NULL,
  message    text,
  link       varchar(300),
  is_read    boolean      DEFAULT false,
  created_at timestamptz  DEFAULT now()
);

CREATE INDEX idx_notifications_user ON notifications(user_id);

-- ─── RLS ─────────────────────────────────────────────────────────────────────

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "notifications_select_own"
  ON notifications FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "notifications_update_own"
  ON notifications FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "notifications_delete_own"
  ON notifications FOR DELETE
  USING (auth.uid() = user_id);

-- Allow inserts from service role (server-side) and from triggers/functions
-- No INSERT policy for anon — notifications are created server-side
CREATE POLICY "notifications_insert_service"
  ON notifications FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Enable realtime for notifications
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
