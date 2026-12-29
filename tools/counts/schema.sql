CREATE TABLE IF NOT EXISTS counts (
  day TEXT NOT NULL,
  metric TEXT NOT NULL,
  bucket TEXT NOT NULL,
  total INTEGER NOT NULL,
  PRIMARY KEY (day, metric, bucket)
) WITHOUT ROWID;
