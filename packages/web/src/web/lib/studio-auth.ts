import { createAuthClient } from "better-auth/react";
export const studioAuth = createAuthClient({ baseURL: window.location.origin });
