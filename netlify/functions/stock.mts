import type { Config } from "@netlify/functions";
import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { products } from "../../db/schema.js";

type OrderItem = { id: string; qty: number };

async function getStockMap() {
  const rows = await db.select().from(products);
  const stock: Record<string, number | null> = {};
  for (const row of rows) stock[row.id] = row.stock;
  return stock;
}

function parseItems(body: unknown): OrderItem[] {
  if (!body || typeof body !== "object" || !Array.isArray((body as any).items)) {
    throw new Error("Request must include an `items` array");
  }
  const items = (body as any).items as unknown[];
  if (!items.length) throw new Error("Order has no items");

  return items.map((item) => {
    if (
      !item ||
      typeof item !== "object" ||
      typeof (item as any).id !== "string" ||
      !Number.isInteger((item as any).qty) ||
      (item as any).qty <= 0
    ) {
      throw new Error("Each item needs a string `id` and a positive integer `qty`");
    }
    return { id: (item as any).id, qty: (item as any).qty };
  });
}

export default async (req: Request) => {
  if (req.method === "GET") {
    const stock = await getStockMap();
    return Response.json({ stock });
  }

  if (req.method === "POST") {
    let items: OrderItem[];
    try {
      items = parseItems(await req.json());
    } catch (err) {
      return Response.json({ error: (err as Error).message }, { status: 400 });
    }

    try {
      const stock = await db.transaction(async (tx) => {
        for (const item of items) {
          const [row] = await tx.select().from(products).where(eq(products.id, item.id));
          if (!row) throw new Error(`Unknown product: ${item.id}`);
          if (row.stock !== null) {
            if (row.stock < item.qty) {
              throw new Error(`Only ${row.stock} left in stock for ${item.id}`);
            }
            await tx.update(products).set({ stock: row.stock - item.qty }).where(eq(products.id, item.id));
          }
        }
        const rows = await tx.select().from(products);
        const result: Record<string, number | null> = {};
        for (const row of rows) result[row.id] = row.stock;
        return result;
      });

      return Response.json({ stock });
    } catch (err) {
      return Response.json({ error: (err as Error).message }, { status: 409 });
    }
  }

  return new Response("Method not allowed", { status: 405 });
};

export const config: Config = {
  path: "/api/stock",
  method: ["GET", "POST"],
};
