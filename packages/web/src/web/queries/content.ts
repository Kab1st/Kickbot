import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { defaultContent, type SiteContent } from "../../api/content-schema";
import { orpc } from "../lib/api";

// Site copy. Visitors get the published copy; admins opened with ?preview=1 get the draft.
export function useSiteContent(preview: boolean): SiteContent {
  const published = useQuery(orpc.content.published.queryOptions());
  const draft = useQuery({
    ...orpc.content.draft.queryOptions(),
    enabled: preview,
    retry: false,
  });
  if (preview && draft.data) return draft.data;
  return published.data ?? defaultContent;
}

export function useContentAdmin(enabled: boolean) {
  const cache = useQueryClient();
  const me = useQuery({ ...orpc.content.me.queryOptions(), staleTime: 60_000 });
  const draft = useQuery({
    ...orpc.content.draft.queryOptions(),
    enabled: enabled && me.data?.isAdmin === true,
    retry: false,
  });
  const saveDraft = useMutation(orpc.content.saveDraft.mutationOptions({
    onSuccess: () => cache.invalidateQueries({ queryKey: orpc.content.draft.queryKey() }),
  }));
  const publish = useMutation(orpc.content.publish.mutationOptions({
    onSuccess: () => {
      cache.invalidateQueries({ queryKey: orpc.content.published.queryKey() });
      cache.invalidateQueries({ queryKey: orpc.content.draft.queryKey() });
    },
  }));
  return { me, draft, saveDraft, publish };
}
