import type { WorkOrder, WorkOrderDetails, WorkOrderInput } from '@pms/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { workOrdersKey } from '@/lib/query-client';

/** Every work order, newest first, including archived ones. */
export const useWorkOrders = () =>
  useQuery({ queryKey: workOrdersKey, queryFn: () => api.get<WorkOrder[]>('/work-orders') });

export function useCreateWorkOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: WorkOrderInput) => api.post<WorkOrder>('/work-orders', input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: workOrdersKey }),
  });
}

export function useUpdateWorkOrder(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (details: WorkOrderDetails) => api.put<WorkOrder>(`/work-orders/${id}`, details),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: workOrdersKey }),
  });
}
