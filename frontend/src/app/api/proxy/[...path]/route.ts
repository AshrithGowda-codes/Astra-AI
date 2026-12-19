const BACKEND_URL = "http://127.0.0.1:8000";

async function proxyRequest(
  request: Request,
  context: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path } = await context.params;

    // Only allow API paths; never accept arbitrary destination URLs.
    if (!path.length || path.some(part => part === "..")) {
      return Response.json({ detail: "Invalid API path" }, { status: 400 });
    }

    const incomingUrl = new URL(request.url);
    const targetUrl = new URL(
      `/api/${path.map(encodeURIComponent).join("/")}${incomingUrl.search}`,
      BACKEND_URL
    );

    const headers = new Headers();
    const authorization = request.headers.get("authorization");
    const contentType = request.headers.get("content-type");
    const accept = request.headers.get("accept");

    if (authorization) headers.set("Authorization", authorization);
    if (contentType) headers.set("Content-Type", contentType);
    if (accept) headers.set("Accept", accept);

    const method = request.method;
    const body =
      method === "GET" || method === "HEAD"
        ? undefined
        : await request.arrayBuffer();

    const upstream = await fetch(targetUrl, {
      method,
      headers,
      body,
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(30000),
    });

    const responseHeaders = new Headers();
    const upstreamContentType = upstream.headers.get("content-type");
    const disposition = upstream.headers.get("content-disposition");

    if (upstreamContentType) {
      responseHeaders.set("Content-Type", upstreamContentType);
    }
    if (disposition) {
      responseHeaders.set("Content-Disposition", disposition);
    }

    return new Response(
      method === "HEAD" || upstream.status === 204
        ? null
        : await upstream.arrayBuffer(),
      {
        status: upstream.status,
        headers: responseHeaders,
      }
    );
  } catch (error) {
    console.error("ASTRA AI API proxy error:", error);

    return Response.json(
      { detail: "Backend service is unavailable" },
      { status: 502 }
    );
  }
}

export async function GET(request: Request, context: any) {
  return proxyRequest(request, context);
}

export async function POST(request: Request, context: any) {
  return proxyRequest(request, context);
}

export async function PUT(request: Request, context: any) {
  return proxyRequest(request, context);
}

export async function PATCH(request: Request, context: any) {
  return proxyRequest(request, context);
}

export async function DELETE(request: Request, context: any) {
  return proxyRequest(request, context);
}

export async function HEAD(request: Request, context: any) {
  return proxyRequest(request, context);
}