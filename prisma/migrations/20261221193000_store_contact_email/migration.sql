ALTER TABLE "StoreSettings"
  ALTER COLUMN "contactEmail" SET DEFAULT 'info@lacasadelosprimos.com.uy';

UPDATE "StoreSettings"
SET "contactEmail" = 'info@lacasadelosprimos.com.uy'
WHERE "id" = 'store' AND BTRIM("contactEmail") = '';
