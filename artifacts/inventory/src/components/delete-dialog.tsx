import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useInventoryMutations } from "@/hooks/use-inventory";
import { useToast } from "@/hooks/use-toast";
import type { InventoryItem } from "@workspace/api-client-react";

interface DeleteDialogProps {
  item: InventoryItem | null;
  onClose: () => void;
}

export function DeleteDialog({ item, onClose }: DeleteDialogProps) {
  const { deleteItem } = useInventoryMutations();
  const { toast } = useToast();

  const handleDelete = async () => {
    if (!item) return;
    try {
      await deleteItem.mutateAsync({ id: item.id });
      toast({
        title: "Item deleted",
        description: `${item.name} has been removed from inventory.`,
      });
      onClose();
    } catch (err) {
      toast({
        title: "Error",
        description: "Failed to delete item.",
        variant: "destructive",
      });
    }
  };

  return (
    <AlertDialog open={!!item} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
          <AlertDialogDescription>
            This action cannot be undone. This will permanently delete{" "}
            <span className="font-semibold text-foreground">{item?.name}</span> from the
            inventory records.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleteItem.isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault();
              handleDelete();
            }}
            disabled={deleteItem.isPending}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {deleteItem.isPending ? "Deleting..." : "Delete Item"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
