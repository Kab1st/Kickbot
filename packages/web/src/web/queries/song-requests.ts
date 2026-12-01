import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { orpc } from "../lib/api";

export function useSongRequests(ownerId: string) {
  const cache = useQueryClient();
  const options = orpc.songRequests.status.queryOptions();
  const queryKey = [...options.queryKey, ownerId] as const;
  const refresh = () => cache.invalidateQueries({ queryKey });
  const state = useQuery({ ...options, queryKey, refetchInterval: 5000, retry: false });
  const settings = useMutation(orpc.songRequests.settings.mutationOptions({ onSettled: refresh }));
  const transition = useMutation(
    orpc.songRequests.transition.mutationOptions({ onSettled: refresh }),
  );
  const move = useMutation(orpc.songRequests.move.mutationOptions({ onSettled: refresh }));
  return { state, settings, transition, move };
}
