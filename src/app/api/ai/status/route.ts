import { NextResponse } from 'next/server';
import { DEFAULT_GEMINI_MODEL, isGeminiConfigured } from '@/lib/gemini';

export async function GET() {
  return NextResponse.json({
    configured: isGeminiConfigured(),
    model: DEFAULT_GEMINI_MODEL,
  });
}
