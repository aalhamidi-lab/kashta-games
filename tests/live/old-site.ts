const content = {
  qbank: 10,
  title: "ملح اللمّة",
  sub: "سطر من الموقع القديم",
  slots: 14,
  questions: [["تاريخ", "سؤال أضافه المدير؟", "نعم", ["لا", "يمكن", "أحيانًا", "نادرًا", "أبدًا"], "", 1]],
  topics: ["موضوع أضافه المدير"],
  images: ["pic1", "huge", "gone"],
};

// what: the old site's database as its own code left it. "huge" was cut into pieces, and "gone" is listed but not there.
export const OLD_DATABASE = `
CREATE TABLE kv (k TEXT PRIMARY KEY, v BLOB NOT NULL, e INTEGER NOT NULL DEFAULT 1, n INTEGER NOT NULL DEFAULT 0);
INSERT INTO kv (k, v) VALUES ('content', '${JSON.stringify(content)}');
INSERT INTO kv (k, v) VALUES ('img/pic1', X'FFD8FFE0010203');
INSERT INTO kv (k, v, n) VALUES ('img/huge', X'FFD8', 2);
`;
