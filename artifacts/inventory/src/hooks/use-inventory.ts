import { useQueryClient } from "@tanstack/react-query";
import {
  useListInventoryItems,
  useCreateInventoryItem,
  useUpdateInventoryItem,
  useDeleteInventoryItem,
  type ListInventoryItemsParams,
} from "@workspace/api-client-react";

export function useInventory(params?: ListInventoryItemsParams) {
  return useListInventoryItems(params);
}

export function useInventoryMutations() {
  const queryClient = useQueryClient();

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/inventory"] });
    queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
  };

  const createItem = useCreateInventoryItem({
    mutation: { onSuccess: invalidate },
  });

  const updateItem = useUpdateInventoryItem({
    mutation: { onSuccess: invalidate },
  });

  const deleteItem = useDeleteInventoryItem({
    mutation: { onSuccess: invalidate },
  });

  return {
    createItem,
    updateItem,
    deleteItem,
  };
}
