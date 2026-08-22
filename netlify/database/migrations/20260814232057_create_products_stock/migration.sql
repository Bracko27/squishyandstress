CREATE TABLE "products" (
	"id" text PRIMARY KEY,
	"stock" integer
);

INSERT INTO "products" ("id", "stock") VALUES
	('butter', 2),
	('stressballs', 16),
	('paws', 10),
	('qubes', 12),
	('dumplings', 22)
ON CONFLICT ("id") DO NOTHING;
