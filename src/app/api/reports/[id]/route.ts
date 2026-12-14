import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.id) {
            return NextResponse.json({ success: false, error: 'Yetkisiz erişim.' }, { status: 401 });
        }

        const { id } = await params;
        const report = await prisma.report.findFirst({ where: { id, userId: session.user.id as string } });
        if (!report) {
            return NextResponse.json({ success: false, error: 'Rapor bulunamadı.' }, { status: 404 });
        }
        return NextResponse.json({ success: true, report });
    } catch (error) {
        console.error('Report read error:', error);
        return NextResponse.json({ success: false, error: 'Sunucu hatası' }, { status: 500 });
    }
}
