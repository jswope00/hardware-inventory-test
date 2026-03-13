import { useQueryClient } from "@tanstack/react-query";
import {
  useListCategories,
  useCreateCategory,
} from "@workspace/api-client-react";

export function useCategories() {
  return useListCategories();
}

export function useCategoryMutations() {
  const queryClient = useQueryClient();

  const createCategory = useCreateCategory({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      },
    },
  });

  return { createCategory };
}
