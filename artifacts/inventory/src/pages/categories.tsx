import { useState } from "react";
import { Plus, FolderTree } from "lucide-react";
import { Layout } from "@/components/layout";
import { useCategories } from "@/hooks/use-categories";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CategoryDialog } from "@/components/categories/category-dialog";
import { Badge } from "@/components/ui/badge";

export default function CategoriesPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const { data: categories, isLoading, error } = useCategories();

  return (
    <Layout>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            Categories
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage classifications for your inventory items
          </p>
        </div>
        <Button onClick={() => setDialogOpen(true)} className="shadow-sm">
          <Plus className="w-4 h-4 mr-2" />
          Add Category
        </Button>
      </div>

      <div className="bg-card border border-border/50 rounded-xl shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-muted-foreground flex flex-col items-center">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4" />
            Loading categories...
          </div>
        ) : error ? (
          <div className="p-12 text-center text-destructive">
            Failed to load categories.
          </div>
        ) : !categories || categories.length === 0 ? (
          <div className="p-16 text-center text-muted-foreground flex flex-col items-center">
            <FolderTree className="w-12 h-12 mb-4 text-muted-foreground/50" />
            <h3 className="text-lg font-medium text-foreground mb-1">No categories</h3>
            <p className="text-sm max-w-sm mx-auto">
              You haven't created any categories yet. Grouping items by category helps keep your inventory organized.
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="w-[250px]">Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="text-right">Items in Category</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {categories.map((cat) => (
                <TableRow key={cat.id} className="hover:bg-muted/30 transition-colors">
                  <TableCell className="font-medium text-foreground">
                    {cat.name}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {cat.description || <span className="italic">No description</span>}
                  </TableCell>
                  <TableCell className="text-right">
                    <Badge variant="secondary" className="px-2.5 py-0.5 font-medium shadow-none">
                      {cat.itemCount} items
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <CategoryDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </Layout>
  );
}
