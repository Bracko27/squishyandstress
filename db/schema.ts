import { pgTable, text, integer } from "drizzle-orm/pg-core";

// stock is the shared source of truth for remaining units of each product.
// null means the product isn't stock-tracked (e.g. price/availability TBD).
export const products = pgTable("products", {
  id: text().primaryKey(),
  stock: integer(),
});
