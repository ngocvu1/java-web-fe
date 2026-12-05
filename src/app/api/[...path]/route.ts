import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

function getTargetBase(): string {
  const raw = process.env.API_PROXY_TARGET || 'http://localhost:8080';
  return raw.replace(/\/+$/, '');
}

async function proxyRequest(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  const { path } = await context.params;
  const search = req.nextUrl.search || '';
  const targetUrl = `${getTargetBase()}/api/${path.join('/')}${search}`;

  const headers = new Headers();
  const contentType = req.headers.get('content-type');
  if (contentType) headers.set('content-type', contentType);
  const auth = req.headers.get('authorization');
  if (auth) headers.set('authorization', auth);
  const accept = req.headers.get('accept');
  if (accept) headers.set('accept', accept);

  const method = req.method.toUpperCase();
  const hasBody = method !== 'GET' && method !== 'HEAD';
  const body = hasBody ? await req.arrayBuffer() : undefined;

  try {
    const upstream = await fetch(targetUrl, {
      method,
      headers,
      body: hasBody && body && body.byteLength > 0 ? body : undefined,
      cache: 'no-store',
    });

    const respHeaders = new Headers();
    const upstreamContentType = upstream.headers.get('content-type');
    if (upstreamContentType) {
      respHeaders.set('content-type', upstreamContentType);
    }

    const data = await upstream.arrayBuffer();
    if (upstream.status === 204 || upstream.status === 304) {
      return new NextResponse(null, {
        status: upstream.status,
        headers: respHeaders,
      });
    }
    return new NextResponse(data, {
      status: upstream.status,
      headers: respHeaders,
    });
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json(
      {
        ok: false,
        message: `Không thể kết nối tới Back-end (${getTargetBase()}). Hãy chắc chắn Spring Boot đang chạy.`,
        detail,
      },
      { status: 502 }
    );
  }
}

export const GET = proxyRequest;
export const POST = proxyRequest;
export const PUT = proxyRequest;
export const PATCH = proxyRequest;
export const DELETE = proxyRequest;
export const OPTIONS = proxyRequest;
