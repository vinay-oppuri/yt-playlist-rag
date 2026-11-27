import { jwtClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

export function createBrowserAuthClient(baseURL?: string) {
  return createAuthClient({
    ...(baseURL ? { baseURL } : {}),
    plugins: [jwtClient()],
  });
}

export const authClient = createBrowserAuthClient();
