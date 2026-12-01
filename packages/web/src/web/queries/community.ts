import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { orpc } from "../lib/api";

export function useCreatorCommunity() {
  const cache = useQueryClient();
  const status = orpc.community.status.queryOptions();
  const refresh = () => cache.invalidateQueries({ queryKey: status.queryKey });
  const state = useQuery({ ...status, refetchInterval: 5000 });
  const visibility = useMutation(orpc.community.visibility.mutationOptions({ onSuccess: refresh }));
  const start = useMutation(orpc.community.start.mutationOptions({ onSuccess: refresh }));
  const close = useMutation(orpc.community.close.mutationOptions({ onSuccess: refresh }));
  const draw = useMutation(orpc.community.draw.mutationOptions({ onSuccess: refresh }));
  return { state, visibility, start, close, draw };
}
export function useViewerCommunity(slug: string) {
  return useQuery({
    ...orpc.community.viewer.queryOptions({ input: { slug } }),
    refetchInterval: 10000,
    retry: false,
  });
}
