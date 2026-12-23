CREATE TABLE "GirisKaydi" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "email" TEXT NOT NULL,
    "olay" TEXT NOT NULL,
    "ip" TEXT NOT NULL,
    "isp" TEXT,
    "asn" INTEGER,
    "ulke" TEXT,
    "tarayici" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "GirisKaydi_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "GirisKaydi_createdAt_idx" ON "GirisKaydi"("createdAt");
CREATE INDEX "GirisKaydi_ip_idx" ON "GirisKaydi"("ip");

ALTER TABLE "GirisKaydi" ADD CONSTRAINT "GirisKaydi_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
