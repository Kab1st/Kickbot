import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { orpc, client } from "../lib/api";
export type StudioData = Awaited<ReturnType<typeof client.studio.status>>;
export type StudioItem = StudioData["items"][number];
export function useStudio(enabled: boolean) {
  const cache = useQueryClient();
  const query = orpc.studio.status.queryOptions();
  const done = () => cache.invalidateQueries({ queryKey: query.queryKey });
  const state = useQuery({
    ...query,
    enabled,
    retry: false,
    refetchInterval: enabled ? 30_000 : false,
  });
  const startSender = useMutation(orpc.studio.startSender.mutationOptions());
  const removeSender = useMutation(orpc.studio.removeSender.mutationOptions({ onSuccess: done }));
  const connect = useMutation(orpc.studio.connect.mutationOptions({ onSuccess: done }));
  const disconnect = useMutation(orpc.studio.disconnect.mutationOptions({ onSuccess: done }));
  const save = useMutation(orpc.studio.save.mutationOptions({ onSuccess: done }));
  const remove = useMutation(orpc.studio.remove.mutationOptions({ onSuccess: done }));
  const clear = () => cache.removeQueries({ queryKey: query.queryKey });
  return { state, startSender, removeSender, connect, disconnect, save, remove, clear };
}
