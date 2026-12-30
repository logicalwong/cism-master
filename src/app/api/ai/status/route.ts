import { NextResponse } from 'next/server';
import { getActiveAiStatus } from '@/lib/ai';

export async function GET() {
  return NextResponse.json(getActiveAiStatus());
}
