import { useQuery } from "@tanstack/react-query";
import { orpc } from "../lib/api";

export function useCreatorProfile(slug: string) {
  return useQuery({
    ...orpc.creators.lookup.queryOptions({ input: { slug } }),
    enabled: !!slug,
    staleTime: 40_000,
    retry: false,
  });
}
