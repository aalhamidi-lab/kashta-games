import { createServer } from "node:http";

export const OLD_SITE_PORT = 9311;
export const OLD_PIN = "old-pin-7";

const content = {
  qbank: 10,
  title: "ملح اللمّة",
  sub: "سطر من الموقع القديم",
  slots: 14,
  questions: [["تاريخ", "سؤال أضافه المدير؟", "نعم", ["لا", "يمكن", "أحيانًا", "نادرًا", "أبدًا"], "", 1]],
  topics: ["موضوع أضافه المدير"],
  images: ["pic1", "gone"],
};

const picture = Buffer.from([255, 216, 255, 224, 1, 2, 3]);

const answerTo = (url: string, pin: string) => {
  if (url === "/api/img/pic1") return { status: 200, type: "image/jpeg", body: picture };
  const status = url === "/api/host" ? 200 : 404;
  const isRefused = status === 200 && pin !== OLD_PIN;
  return { status: isRefused ? 401 : status, type: "application/json", body: JSON.stringify({ content }) };
};

// what: stands in for the old site, with the two addresses the import reads.
export const startOldSite = async () => {
  const server = createServer((request, response) => {
    const pin = decodeURIComponent(String(request.headers["x-pin"] ?? ""));
    const { status, type, body } = answerTo(request.url ?? "", pin);
    response.writeHead(status, { "content-type": type });
    response.end(body);
  });
  await new Promise<void>(resolve => {
    server.listen(OLD_SITE_PORT, "127.0.0.1", resolve);
  });
  return () => server.close();
};
