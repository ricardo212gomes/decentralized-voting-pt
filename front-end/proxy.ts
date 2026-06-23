import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import jwt from 'jsonwebtoken';

export async function proxy(req: NextRequest) {
  const jwtSecret = process.env.JWT_SECRET;
  const token = req.cookies.get('ama_session')?.value;

  if (!jwtSecret || !token) {
    return NextResponse.redirect(new URL('/', req.url));
  }

  try {
    jwt.verify(token, jwtSecret);
    return NextResponse.next();
  } catch {
    return NextResponse.redirect(new URL('/', req.url));
  }
}

export const config = {
  matcher: ['/vote/:path*', '/dashboard/:path*'],
};
