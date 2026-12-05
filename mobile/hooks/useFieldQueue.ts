import { useEffect, useState } from 'react';
import {
  getFieldQueue,
  subscribeToFieldQueue
} from '../utils/offlineWorkOrders';

export default function useFieldQueue(workOrderId: number) {
  const [entries, setEntries] = useState<
    Awaited<ReturnType<typeof getFieldQueue>>
  >([]);
  useEffect(() => {
    let mounted = true;
    const refresh = () => {
      getFieldQueue()
        .then((queue) => {
          if (mounted)
            setEntries(
              queue.filter((entry) => entry.workOrderId === workOrderId)
            );
        })
        .catch(() => {});
    };
    const unsubscribe = subscribeToFieldQueue(refresh);
    refresh();
    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [workOrderId]);
  return entries;
}
