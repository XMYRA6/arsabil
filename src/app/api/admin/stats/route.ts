import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/** Yalnız servis ADI döner; anahtar değerleri istemciye gitmez. */
const SERVISLER: [string, string[]][] = [
    ["Akif", ["OPENAI_API_KEY"]],
    ["E-posta", ["RESEND_API_KEY"]],
    ["Görsel yükleme", ["CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"]],
];

export async function GET() {
    try {
        const session = await getServerSession(authOptions);
        if (!session || session.user?.role !== "ADMIN") {
            return NextResponse.json({ message: "Yetkisiz." }, { status: 403 });
        }

        const simdi = new Date();
        const haftaBasi = new Date(simdi.getTime() - 7 * 24 * 60 * 60 * 1000);
        const ayBasi = new Date(Date.UTC(simdi.getUTCFullYear(), simdi.getUTCMonth(), 1));

        const [users, reports, listings, offers, pendingListings, weekReports, unverified, districtPrices, akif] = await Promise.all([
            prisma.user.count(),
            prisma.report.count(),
            prisma.listing.count({ where: { isActive: true } }),
            prisma.offer.count(),
            prisma.listing.count({ where: { status: 'PENDING' } }),
            prisma.report.count({ where: { createdAt: { gte: haftaBasi } } }),
            prisma.user.count({ where: { emailVerified: null, password: { not: null } } }),
            prisma.districtPrice.count(),
            prisma.akifTurnLog.aggregate({ _sum: { estCostUsd: true }, where: { createdAt: { gte: ayBasi } } }),
        ]);

        return NextResponse.json({
            users, reports, listings, offers, pendingListings, weekReports, unverified, districtPrices,
            akifCostUsd: akif._sum.estCostUsd ?? 0,
            missingServices: SERVISLER.filter(([, ad]) => ad.some(a => !process.env[a])).map(([ad]) => ad),
        });
    } catch (error) {
        console.error("Admin stats error:", error);
        return NextResponse.json({ message: "Hata oluştu." }, { status: 500 });
    }
}
