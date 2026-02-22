import { getSession } from './auth';
import { NextResponse } from 'next/server';

export async function requireSession() {
  const session = await getSession();

  if (!session) {
    throw new Error('UNAUTHORIZED');
  }

  return session;
}

export async function requireSessionOrResponse() {
  const session = await getSession();

  if (!session) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  return session;
}