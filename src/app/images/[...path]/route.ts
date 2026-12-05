import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

function getTargetBase(): string {
  const raw = process.env.API_PROXY_TARGET || 'http://localhost:8080';
  return raw.replace(/\/+$/, '');
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  const { path } = await context.params;
  const targetUrl = `${getTargetBase()}/images/${path.join('/')}`;

  try {
    const upstream = await fetch(targetUrl, { cache: 'no-store' });
    if (!upstream.ok) {
      return new NextResponse(null, { status: upstream.status });
    }
    const headers = new Headers();
    const ct = upstream.headers.get('content-type');
    if (ct) headers.set('content-type', ct);
    headers.set('cache-control', 'public, max-age=3600');
    const data = await upstream.arrayBuffer();
    return new NextResponse(data, { status: 200, headers });
  } catch {
    return new NextResponse(null, { status: 404 });
  }
}
