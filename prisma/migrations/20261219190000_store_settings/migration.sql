BEGIN;

CREATE TABLE "StoreSettings" (
    "id" TEXT NOT NULL DEFAULT 'store',
    "whatsappNumber" TEXT NOT NULL DEFAULT '59892188981',
    "instagramUrl" TEXT NOT NULL DEFAULT 'https://www.instagram.com/la_casadelos_primos/',
    "contactEmail" TEXT NOT NULL DEFAULT '',
    "pickupEnabled" BOOLEAN NOT NULL DEFAULT true,
    "pickupAddress" TEXT NOT NULL DEFAULT 'Zona Ruta Perimetral 102 y Belloni, Montevideo.',
    "pickupNotes" TEXT NOT NULL DEFAULT '',
    "deliveryConsultationEnabled" BOOLEAN NOT NULL DEFAULT true,
    "deliveryNotes" TEXT NOT NULL DEFAULT 'Costo y disponibilidad a consultar por WhatsApp.',
    "transferInstructionsEnabled" BOOLEAN NOT NULL DEFAULT false,
    "bankName" TEXT NOT NULL DEFAULT '',
    "bankAccountHolder" TEXT NOT NULL DEFAULT '',
    "bankAccountNumber" TEXT NOT NULL DEFAULT '',
    "bankAccountType" TEXT NOT NULL DEFAULT '',
    "transferNotes" TEXT NOT NULL DEFAULT '',
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "StoreSettings_pkey" PRIMARY KEY ("id")
);

INSERT INTO "StoreSettings" ("id", "updatedAt") VALUES ('store', CURRENT_TIMESTAMP);
ALTER TABLE "Order" ADD COLUMN "transferInstructions" JSONB;

COMMIT;
