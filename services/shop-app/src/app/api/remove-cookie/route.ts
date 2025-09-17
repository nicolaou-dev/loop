import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function POST() {
  try {
    const cookieStore = await cookies();
    cookieStore.delete('better-auth.session_token');

    return NextResponse.json({ message: 'Cookie removed successfully' });
  } catch (error) {
    console.error('Error removing cookie:', error);
    return NextResponse.json(
      { error: 'Failed to remove cookie' },
      { status: 500 }
    );
  }
}