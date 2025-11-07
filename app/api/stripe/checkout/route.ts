import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const plan = searchParams.get("plan") || "basic";
  // Placeholder: redirect to a mock success page or dashboard
  return NextResponse.redirect(new URL(`/dashboard?subscribed=${plan}`, req.url));
}
