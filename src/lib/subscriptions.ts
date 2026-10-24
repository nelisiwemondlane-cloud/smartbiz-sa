import { queryOptions, useQuery } from "@tanstack/react-query";
import { getSubscription } from "@/lib/subscriptions.functions";

export const subscriptionQuery = queryOptions({
  queryKey: ["subscription"],
  queryFn: () => getSubscription(),
  staleTime: 0,
  refetchInterval: 60000,
  retry: 1,
});

export function useSubscription() {
  const query = useQuery(subscriptionQuery);
  return { ...query, pro: query.data?.pro === true && !query.isError };
}