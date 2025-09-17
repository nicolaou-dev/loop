import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const url = searchParams.get("url");

  if (!url) {
    return Response.redirect(new URL("/", request.url));
  }

  // Validate that it's a safe external URL (optional security check)
  try {
    new URL(url);
    return Response.redirect(url);
  } catch {
    return Response.redirect(new URL("/", request.url));
  }
}