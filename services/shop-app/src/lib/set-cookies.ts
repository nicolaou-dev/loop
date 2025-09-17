"use server";

import setCookieParser from "set-cookie-parser";
import { cookies } from "next/headers";

export async function propagate(setCookieLines: string[]) {
  const store = await cookies();
  for (const raw of setCookieLines) {
    const c = setCookieParser.parseString(raw);

    store.set({
      name: c.name,
      value: c.value,
      path: c.path ?? "/",
      domain: c.domain,
      secure: c.secure,
      maxAge: c.maxAge,
      httpOnly: c.httpOnly,
      sameSite: c.sameSite as any,
      expires: c.expires ? new Date(c.expires) : undefined,
    });
  }
}
