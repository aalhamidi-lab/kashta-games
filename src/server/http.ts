export type Failure =
  | "badRequest"
  | "notFound"
  | "tooMany"
  | "tooLarge"
  | "notOwner"
  | "wrongPin"
  | "noPin"
  | "lastSegment"
  | "noOldSite"
  | "oldSiteSilent"
  | "codeTaken"
  | "codeOfYours"
  | "someoneJoined"
  | "unknown";

const STATUS: Record<Failure, number> = {
  badRequest: 400,
  notFound: 404,
  tooMany: 429,
  tooLarge: 413,
  notOwner: 401,
  wrongPin: 403,
  noPin: 503,
  lastSegment: 409,
  noOldSite: 503,
  oldSiteSilent: 502,
  codeTaken: 409,
  codeOfYours: 409,
  someoneJoined: 409,
  unknown: 500,
};

export const reply = (body: unknown, cookie: string | null = null) => {
  const response = Response.json(body, { headers: { "cache-control": "no-store" } });
  if (cookie !== null) response.headers.append("set-cookie", cookie);
  return response;
};

export const fail = (error: Failure) =>
  Response.json({ error }, { status: STATUS[error], headers: { "cache-control": "no-store" } });

export const readJson = async (request: Request): Promise<unknown> => {
  try {
    return await request.json();
  } catch {
    return null;
  }
};

// why: a browser hides why it could not connect, and it reads the reason of a line that closes.
export const closedSocket = (reason: number) => {
  const { 0: client, 1: server } = new WebSocketPair();
  server.accept();
  server.close(reason);
  return new Response(null, { status: 101, webSocket: client });
};
