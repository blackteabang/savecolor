-- Split optional news consent from the required personal-info consent.
--
-- Existing rows keep news_consent NULL. Those signatures were stored when
-- one checkbox covered both personal-info use and news updates (`agreed`).
-- NULL means "recorded before the split", not "declined".
-- New rows write 1 (opted in) or 0 (declined) explicitly.
-- Do not backfill NULL from `agreed`: that would mark a later "news declined"
-- signature as opted in if this file is applied after the new form is live.
--
-- Run once on D1 before deploying the site that sends newsConsent.
-- Re-running fails with "duplicate column name: news_consent".

ALTER TABLE signatures ADD COLUMN news_consent INTEGER;
