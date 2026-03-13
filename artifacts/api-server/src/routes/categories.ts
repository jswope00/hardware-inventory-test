import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { categoriesTable, insertCategorySchema, inventoryItemsTable } from "@workspace/db/schema";
import { eq, sql } from "drizzle-orm";
import { CreateCategoryBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/categories", async (_req, res) => {
  try {
    const rows = await db
      .select({
        id: categoriesTable.id,
        name: categoriesTable.name,
        description: categoriesTable.description,
        itemCount: sql<number>`cast(count(${inventoryItemsTable.id}) as int)`,
      })
      .from(categoriesTable)
      .leftJoin(inventoryItemsTable, eq(inventoryItemsTable.categoryId, categoriesTable.id))
      .groupBy(categoriesTable.id, categoriesTable.name, categoriesTable.description)
      .orderBy(categoriesTable.name);

    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch categories" });
  }
});

router.post("/categories", async (req, res) => {
  try {
    const parsed = CreateCategoryBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Validation failed", details: parsed.error.message });
      return;
    }

    const validated = insertCategorySchema.safeParse(parsed.data);
    if (!validated.success) {
      res.status(400).json({ error: "Validation failed", details: validated.error.message });
      return;
    }

    const [created] = await db.insert(categoriesTable).values(validated.data).returning();
    res.status(201).json({ ...created, itemCount: 0 });
  } catch (err: unknown) {
    const e = err as { code?: string };
    if (e.code === "23505") {
      res.status(400).json({ error: "Category name already exists" });
      return;
    }
    console.error(err);
    res.status(500).json({ error: "Failed to create category" });
  }
});

router.delete("/categories/:id", async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  try {
    const deleted = await db.delete(categoriesTable).where(eq(categoriesTable.id, id)).returning();
    if (deleted.length === 0) {
      res.status(404).json({ error: "Category not found" });
      return;
    }
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete category" });
  }
});

export default router;
