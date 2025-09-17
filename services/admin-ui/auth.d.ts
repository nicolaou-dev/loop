import type { DefaultSession } from "@auth/core/types";
import type { JWT as DefaultJWT } from "@auth/core/jwt";

declare module "@auth/core/jwt" {
  interface JWT extends DefaultJWT {
    accessToken?: string;
    idToken?: string;
  }
}

declare module "@auth/core/types" {
  interface Session extends DefaultSession {
    accessToken?: string;
    idToken?: string;
  }
}
