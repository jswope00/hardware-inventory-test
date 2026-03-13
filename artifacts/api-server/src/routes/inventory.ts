import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { inventoryItemsTable, categoriesTable, insertInventoryItemSchema } from "@workspace/db/schema";
import { eq, ilike, or, lte, and, SQL } from "drizzle-orm";
import {
  CreateInventoryItemBody,
  UpdateInventoryItemBody,
  GetInventoryItemParams,
  UpdateInventoryItemParams,
  DeleteInventoryItemParams,
  ListInventoryItemsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/inventory", async (req, res) => {
  try {
    const queryParsed = ListInventoryItemsQueryParams.safeParse(req.query);
    if (!queryParsed.success) {
      res.status(400).json({ error: "Invalid query parameters", details: queryParsed.error.message });
      return;
    }

    const { search, category, lowStock } = queryParsed.data;

    const conditions: SQL[] = [];

    if (search) {
      conditions.push(
        or(
          ilike(inventoryItemsTable.name, `%${search}%`),
          ilike(inventoryItemsTable.sku, `%${search}%`)
        )!
      );
    }

    if (category) {
      conditions.push(ilike(categoriesTable.name, category));
    }

    if (lowStock === true) {
      conditions.push(lte(inventoryItemsTable.quantity, inventoryItemsTable.reorderPoint));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const rows = await db
      .select({
        id: inventoryItemsTable.id,
        sku: inventoryItemsTable.sku,
        name: inventoryItemsTable.name,
        description: inventoryItemsTable.description,
        categoryId: inventoryItemsTable.categoryId,
        categoryName: categoriesTable.name,
        quantity: inventoryItemsTable.quantity,
        reorderPoint: inventoryItemsTable.reorderPoint,
        unitPrice: inventoryItemsTable.unitPrice,
        supplier: inventoryItemsTable.supplier,
        location: inventoryItemsTable.location,
        createdAt: inventoryItemsTable.createdAt,
        updatedAt: inventoryItemsTable.updatedAt,
      })
      .from(inventoryItemsTable)
      .leftJoin(categoriesTable, eq(inventoryItemsTable.categoryId, categoriesTable.id))
      .where(whereClause)
      .orderBy(inventoryItemsTable.name);

    res.json(rows.map(formatItem));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch inventory" });
  }
});

router.post("/inventory", async (req, res) => {
  try {
    const parsed = CreateInventoryItemBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Validation failed", details: parsed.error.message });
      return;
    }

    const validated = insertInventoryItemSchema.safeParse({
      ...parsed.data,
      unitPrice: String(parsed.data.unitPrice),
    });
    if (!validated.success) {
      res.status(400).json({ error: "Validation failed", details: validated.error.message });
      return;
    }

    const [created] = await db.insert(inventoryItemsTable).values(validated.data).returning();

    const full = await fetchItemById(created.id);
    if (!full) {
      res.status(500).json({ error: "Failed to retrieve created item" });
      return;
    }
    res.status(201).json(formatItem(full));
  } catch (err: unknown) {
    const e = err as { code?: string };
    if (e.code === "23505") {
      res.status(400).json({ error: "SKU already exists" });
      return;
    }
    console.error(err);
    res.status(500).json({ error: "Failed to create inventory item" });
  }
});

router.get("/inventory/:id", async (req, res) => {
  const paramParsed = GetInventoryItemParams.safeParse({ id: Number(req.params.id) });
  if (!paramParsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  try {
    const item = await fetchItemById(paramParsed.data.id);
    if (!item) {
      res.status(404).json({ error: "Item not found" });
      return;
    }
    res.json(formatItem(item));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch inventory item" });
  }
});

router.put("/inventory/:id", async (req, res) => {
  const paramParsed = UpdateInventoryItemParams.safeParse({ id: Number(req.params.id) });
  if (!paramParsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const bodyParsed = UpdateInventoryItemBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: "Validation failed", details: bodyParsed.error.message });
    return;
  }

  try {
    const updates: Partial<typeof inventoryItemsTable.$inferInsert> = {};
    const body = bodyParsed.data;

    if (body.sku !== undefined) updates.sku = body.sku;
    if (body.name !== undefined) updates.name = body.name;
    if (body.description !== undefined) updates.description = body.description ?? null;
    if (body.categoryId !== undefined) updates.categoryId = body.categoryId ?? null;
    if (body.quantity !== undefined) updates.quantity = body.quantity;
    if (body.reorderPoint !== undefined) updates.reorderPoint = body.reorderPoint;
    if (body.unitPrice !== undefined) updates.unitPrice = String(body.unitPrice);
    if (body.supplier !== undefined) updates.supplier = body.supplier ?? null;
    if (body.location !== undefined) updates.location = body.location ?? null;

    updates.updatedAt = new Date();

    const updated = await db
      .update(inventoryItemsTable)
      .set(updates)
      .where(eq(inventoryItemsTable.id, paramParsed.data.id))
      .returning();

    if (updated.length === 0) {
      res.status(404).json({ error: "Item not found" });
      return;
    }

    const full = await fetchItemById(paramParsed.data.id);
    if (!full) {
      res.status(500).json({ error: "Failed to retrieve updated item" });
      return;
    }
    res.json(formatItem(full));
  } catch (err: unknown) {
    const e = err as { code?: string };
    if (e.code === "23505") {
      res.status(400).json({ error: "SKU already exists" });
      return;
    }
    console.error(err);
    res.status(500).json({ error: "Failed to update inventory item" });
  }
});

router.delete("/inventory/:id", async (req, res) => {
  const paramParsed = DeleteInventoryItemParams.safeParse({ id: Number(req.params.id) });
  if (!paramParsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  try {
    const deleted = await db
      .delete(inventoryItemsTable)
      .where(eq(inventoryItemsTable.id, paramParsed.data.id))
      .returning();

    if (deleted.length === 0) {
      res.status(404).json({ error: "Item not found" });
      return;
    }
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete inventory item" });
  }
});

async function fetchItemById(id: number) {
  const rows = await db
    .select({
      id: inventoryItemsTable.id,
      sku: inventoryItemsTable.sku,
      name: inventoryItemsTable.name,
      description: inventoryItemsTable.description,
      categoryId: inventoryItemsTable.categoryId,
      categoryName: categoriesTable.name,
      quantity: inventoryItemsTable.quantity,
      reorderPoint: inventoryItemsTable.reorderPoint,
      unitPrice: inventoryItemsTable.unitPrice,
      supplier: inventoryItemsTable.supplier,
      location: inventoryItemsTable.location,
      createdAt: inventoryItemsTable.createdAt,
      updatedAt: inventoryItemsTable.updatedAt,
    })
    .from(inventoryItemsTable)
    .leftJoin(categoriesTable, eq(inventoryItemsTable.categoryId, categoriesTable.id))
    .where(eq(inventoryItemsTable.id, id))
    .limit(1);

  return rows[0] ?? null;
}

function formatItem(row: Awaited<ReturnType<typeof fetchItemById>>) {
  if (!row) return null;
  return {
    ...row,
    unitPrice: parseFloat(row.unitPrice as unknown as string),
    categoryName: row.categoryName ?? null,
    categoryId: row.categoryId ?? null,
    description: row.description ?? null,
    supplier: row.supplier ?? null,
    location: row.location ?? null,
  };
}

export default router;
