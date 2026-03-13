import { useState, useMemo } from "react";
import { 
  PackagePlus, 
  Search, 
  AlertTriangle, 
  Wallet, 
  Layers, 
  MoreHorizontal,
  Edit2,
  Trash2,
  FolderTree
} from "lucide-react";
import { Layout } from "@/components/layout";
import { useInventory } from "@/hooks/use-inventory";
import { useCategories } from "@/hooks/use-categories";
import { formatCurrency, cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ItemDialog } from "@/components/item-dialog";
import { DeleteDialog } from "@/components/delete-dialog";
import type { InventoryItem } from "@workspace/api-client-react";

export default function InventoryPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [lowStock, setLowStock] = useState(false);
  
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<InventoryItem | null>(null);

  const { data: items, isLoading, error } = useInventory({
    search: search || undefined,
    category: category !== "all" ? category : undefined,
    lowStock: lowStock || undefined,
  });

  const { data: allItems } = useInventory(); // For un-filtered global stats
  const { data: categories } = useCategories();

  const stats = useMemo(() => {
    const dataSource = allItems || [];
    const totalItems = dataSource.length;
    const lowStockCount = dataSource.filter(i => i.quantity <= i.reorderPoint).length;
    const totalValue = dataSource.reduce((acc, curr) => acc + (curr.quantity * curr.unitPrice), 0);
    return { totalItems, lowStockCount, totalValue };
  }, [allItems]);

  const openEdit = (item: InventoryItem) => {
    setEditingItem(item);
    setDialogOpen(true);
  };

  const openCreate = () => {
    setEditingItem(null);
    setDialogOpen(true);
  };

  return (
    <Layout>
      {/* Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-card rounded-xl p-6 border border-border/50 shadow-sm flex flex-col gap-2">
          <div className="flex items-center gap-2 text-muted-foreground font-medium text-sm">
            <Layers className="w-4 h-4" />
            Total Items
          </div>
          <div className="text-3xl font-bold tracking-tight text-foreground">
            {stats.totalItems}
          </div>
        </div>
        <div className="bg-card rounded-xl p-6 border border-border/50 shadow-sm flex flex-col gap-2">
          <div className="flex items-center gap-2 text-muted-foreground font-medium text-sm">
            <Wallet className="w-4 h-4" />
            Total Value
          </div>
          <div className="text-3xl font-bold tracking-tight text-foreground">
            {formatCurrency(stats.totalValue)}
          </div>
        </div>
        <div className="bg-card rounded-xl p-6 border border-border/50 shadow-sm flex flex-col gap-2">
          <div className="flex items-center gap-2 text-amber-600 font-medium text-sm">
            <AlertTriangle className="w-4 h-4" />
            Low Stock Alerts
          </div>
          <div className="text-3xl font-bold tracking-tight text-amber-600">
            {stats.lowStockCount}
          </div>
        </div>
        <div className="bg-card rounded-xl p-6 border border-border/50 shadow-sm flex flex-col gap-2">
          <div className="flex items-center gap-2 text-muted-foreground font-medium text-sm">
            <FolderTree className="w-4 h-4" />
            Categories
          </div>
          <div className="text-3xl font-bold tracking-tight text-foreground">
            {categories?.length || 0}
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div className="flex flex-1 items-center gap-4 w-full sm:w-auto">
          <div className="relative w-full sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search SKU or name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 w-full bg-card"
            />
          </div>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="w-full sm:max-w-[180px] bg-card">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories?.map((cat) => (
                <SelectItem key={cat.id} value={cat.name}>
                  {cat.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex items-center gap-2">
            <Switch id="low-stock" checked={lowStock} onCheckedChange={setLowStock} />
            <Label htmlFor="low-stock" className="text-sm font-medium cursor-pointer whitespace-nowrap">
              Low Stock
            </Label>
          </div>
        </div>
        <Button onClick={openCreate} className="w-full sm:w-auto shadow-sm">
          <PackagePlus className="w-4 h-4 mr-2" />
          Add Item
        </Button>
      </div>

      {/* Main Table */}
      <div className="bg-card border border-border/50 rounded-xl shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-muted-foreground flex flex-col items-center">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4" />
            Loading inventory...
          </div>
        ) : error ? (
          <div className="p-12 text-center text-destructive">
            Failed to load inventory.
          </div>
        ) : !items || items.length === 0 ? (
          <div className="p-16 text-center text-muted-foreground flex flex-col items-center">
            <PackagePlus className="w-12 h-12 mb-4 text-muted-foreground/50" />
            <h3 className="text-lg font-medium text-foreground mb-1">No items found</h3>
            <p className="text-sm max-w-sm mx-auto">
              {search || category !== "all" || lowStock 
                ? "Try adjusting your filters to see more results." 
                : "Your inventory is currently empty. Click 'Add Item' to get started."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead className="w-[120px]">SKU</TableHead>
                  <TableHead className="min-w-[200px]">Item Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Quantity</TableHead>
                  <TableHead className="text-right">Price</TableHead>
                  <TableHead className="w-[100px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => {
                  const isLowStock = item.quantity <= item.reorderPoint;
                  return (
                    <TableRow key={item.id} className="hover:bg-muted/30 transition-colors">
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {item.sku}
                      </TableCell>
                      <TableCell className="font-medium">
                        {item.name}
                        {item.supplier && (
                          <span className="block text-xs text-muted-foreground font-normal mt-0.5">
                            {item.supplier}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        {item.categoryName ? (
                          <Badge variant="secondary" className="font-normal">
                            {item.categoryName}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground text-xs italic">Uncategorized</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Badge 
                          variant="outline" 
                          className={cn(
                            "ml-auto text-sm px-2.5 py-0.5 shadow-none border-0",
                            isLowStock 
                              ? "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-400" 
                              : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400"
                          )}
                        >
                          {item.quantity}
                        </Badge>
                        {isLowStock && (
                          <span className="block text-[10px] text-red-500 mt-1">
                            Reorder: {item.reorderPoint}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-mono font-medium">
                        {formatCurrency(item.unitPrice)}
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <span className="sr-only">Open menu</span>
                              <MoreHorizontal className="h-4 w-4 text-muted-foreground" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-36">
                            <DropdownMenuItem onClick={() => openEdit(item)} className="cursor-pointer">
                              <Edit2 className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              onClick={() => setDeletingItem(item)}
                              className="text-destructive focus:bg-destructive focus:text-destructive-foreground cursor-pointer"
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <ItemDialog 
        open={dialogOpen} 
        onOpenChange={setDialogOpen} 
        item={editingItem} 
      />
      
      <DeleteDialog 
        item={deletingItem} 
        onClose={() => setDeletingItem(null)} 
      />
    </Layout>
  );
}
