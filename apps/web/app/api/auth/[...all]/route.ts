import { getAuth, toNextJsHandler } from "@repo/auth/server";

const handleAuthRequest = (request: Request) => {
  const { GET: handler } = toNextJsHandler(getAuth());
  return handler(request);
};

export const GET = handleAuthRequest;
export const POST = handleAuthRequest;
export const PATCH = handleAuthRequest;
export const PUT = handleAuthRequest;
export const DELETE = handleAuthRequest;
