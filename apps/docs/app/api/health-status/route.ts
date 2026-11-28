import { NextResponse } from "next/server";

export async function GET() {
  const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL?.trim() || "http://127.0.0.1:8000";
  try {
    const res = await fetch(`${apiBaseUrl}/api/health`, {
      signal: AbortSignal.timeout(1000),
      cache: "no-store",
    });
    return NextResponse.json({ status: res.ok ? "online" : "offline" });
  } catch {
    return NextResponse.json({ status: "offline" });
  }
}
