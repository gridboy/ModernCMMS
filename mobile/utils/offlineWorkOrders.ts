import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import { getOfflineSession } from './offlineSession';
import type WorkOrder from '../models/workOrder';
import type { Task } from '../models/tasks';

type Status = Pick<WorkOrder, 'status' | 'feedback' | 'signature'>;
type TaskFields = Partial<Pick<Task, 'value' | 'notes'>>;
type Change =
  | { kind: 'task'; taskId: number; before: TaskFields; after: TaskFields }
  | { kind: 'status'; before: Status; after: Status; updatedAt?: string }
  | { kind: 'photo'; taskId: number; uri: string; name: string; mime: string };
type Entry = Change & { id: string; workOrderId: number; blocked?: boolean };
type Session = NonNullable<Awaited<ReturnType<typeof getOfflineSession>>>;

let storageLock = Promise.resolve();
let synchronizing = false;
const listeners = new Set<() => void>();
const storageKey = (session: Session) => 'atlas:field-queue:' + session.key;

export function subscribeToFieldQueue(callback: () => void) {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

async function readQueue(session: Session): Promise<Entry[]> {
  return JSON.parse((await AsyncStorage.getItem(storageKey(session))) ?? '[]');
}

export async function getFieldQueue(): Promise<Entry[]> {
  const session = await getOfflineSession();
  return session ? readQueue(session) : [];
}

function updateQueue(session: Session, update: (entries: Entry[]) => Entry[]) {
  const write = storageLock.then(async () => {
    const entries = update(await readQueue(session));
    await AsyncStorage.setItem(storageKey(session), JSON.stringify(entries));
    listeners.forEach((listener) => listener());
  });
  storageLock = write.catch(() => {});
  return write;
}

function makeId() {
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
}

export async function queueFieldChange(workOrderId: number, change: Change) {
  const session = await getOfflineSession();
  if (!session) throw new Error('No active field session');
  await updateQueue(session, (entries) => {
    if (
      entries.some(
        (entry) => entry.workOrderId === workOrderId && entry.kind === 'status'
      )
    ) {
      throw new Error('A status update is already pending for this work order');
    }
    if (change.kind === 'task') {
      const before = { ...change.before };
      for (const entry of entries) {
        if (
          entry.workOrderId !== workOrderId ||
          entry.kind !== 'task' ||
          entry.taskId !== change.taskId
        )
          continue;
        if ('value' in before && 'value' in entry.after)
          before.value = entry.after.value;
        if ('notes' in before && 'notes' in entry.after)
          before.notes = entry.after.notes;
      }
      return [...entries, { ...change, before, id: makeId(), workOrderId }];
    }
    return [...entries, { ...change, id: makeId(), workOrderId }];
  });
}

export async function queueFieldPhoto(
  workOrderId: number,
  taskId: number,
  source: string,
  mime: string
) {
  if (!FileSystem.documentDirectory)
    throw new Error('Local file storage unavailable');
  const extension =
    mime === 'image/png' ? 'png' : mime === 'image/heic' ? 'heic' : 'jpg';
  const name = 'atlas-field-' + makeId() + '.' + extension;
  const uri = FileSystem.documentDirectory + name;
  await FileSystem.copyAsync({ from: source, to: uri });
  try {
    await queueFieldChange(workOrderId, {
      kind: 'photo',
      taskId,
      uri,
      name,
      mime
    });
  } catch (error) {
    await FileSystem.deleteAsync(uri, { idempotent: true });
    throw error;
  }
}

class SyncConflict extends Error {}
class SyncHttpError extends Error {
  constructor(readonly status: number) {
    super('Sync HTTP ' + status);
  }
}

async function request<T>(
  session: Session,
  path: string,
  method = 'GET',
  body?: object | FormData
): Promise<T> {
  const current = await getOfflineSession();
  if (current?.key !== session.key || current.token !== session.token) {
    throw new Error('Field session changed');
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const multipart = body instanceof FormData;
    const response = await fetch(session.url + path, {
      method,
      signal: controller.signal,
      headers: {
        Authorization: 'Bearer ' + session.token,
        Accept: 'application/json',
        ...(multipart ? {} : { 'Content-Type': 'application/json' })
      },
      body: multipart ? body : body ? JSON.stringify(body) : undefined
    });
    if (!response.ok) throw new SyncHttpError(response.status);
    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
}

function sameFields<T extends object>(actual: T, expected: Partial<T>) {
  return Object.entries(expected).every(([key, value]) => {
    const actualValue = actual[key];
    return actualValue == null || value == null
      ? (actualValue ?? '') === (value ?? '')
      : String(actualValue) === String(value);
  });
}

async function send(session: Session, entry: Entry) {
  const orderPath = 'work-orders/' + entry.workOrderId;
  if (entry.kind === 'status') {
    const order = await request<WorkOrder>(session, orderPath);
    if (sameFields(order, entry.after)) return;
    if (
      !sameFields(order, entry.before) ||
      (entry.updatedAt && order.updatedAt !== entry.updatedAt)
    ) {
      throw new SyncConflict();
    }
    await request(session, orderPath + '/change-status', 'PATCH', entry.after);
    return;
  }

  const tasks = await request<Task[]>(
    session,
    'tasks/work-order/' + entry.workOrderId
  );
  const task = tasks.find(({ id }) => id === entry.taskId);
  if (!task) throw new SyncConflict();
  if (entry.kind === 'task') {
    if (sameFields(task, entry.after)) return;
    if (!sameFields(task, entry.before)) throw new SyncConflict();
    const updated = { value: task.value, notes: task.notes, ...entry.after };
    await request(session, 'tasks/' + task.id, 'PATCH', {
      ...updated,
      value: updated.value == null ? null : String(updated.value)
    });
    return;
  }

  if (task.images?.some(({ name }) => name === entry.name)) return;
  const file = await FileSystem.getInfoAsync(entry.uri);
  if (!file.exists) throw new SyncConflict();
  const form = new FormData();
  form.append('files', {
    uri: entry.uri,
    name: entry.name,
    type: entry.mime
  } as unknown as Blob);
  form.append('folder', 'company ' + session.companyId);
  form.append('type', 'IMAGE');
  form.append('hidden', 'false');
  await request(session, 'files/upload?taskId=' + task.id, 'POST', form);
}

export async function retryFieldOrder(workOrderId: number) {
  const session = await getOfflineSession();
  if (!session) throw new Error('No active field session');
  await updateQueue(session, (entries) =>
    entries.map((entry) =>
      entry.workOrderId === workOrderId && entry.blocked
        ? { ...entry, blocked: false }
        : entry
    )
  );
}

export async function syncFieldQueue(onSynced: (workOrderId: number) => void) {
  if (synchronizing) return;
  synchronizing = true;
  try {
    const session = await getOfflineSession();
    if (!session) return;
    const blockedOrders = new Set<number>();
    for (const entry of await readQueue(session)) {
      if (entry.blocked) blockedOrders.add(entry.workOrderId);
      if (blockedOrders.has(entry.workOrderId)) continue;
      try {
        await send(session, entry);
      } catch (error) {
        const rejected =
          error instanceof SyncHttpError &&
          error.status >= 400 &&
          error.status < 500 &&
          ![401, 408, 429].includes(error.status);
        if (!(error instanceof SyncConflict) && !rejected) break;
        await updateQueue(session, (entries) =>
          entries.map((item) =>
            item.id === entry.id ? { ...item, blocked: true } : item
          )
        );
        blockedOrders.add(entry.workOrderId);
        continue;
      }
      await updateQueue(session, (entries) =>
        entries.filter(({ id }) => id !== entry.id)
      );
      if (entry.kind === 'photo') {
        await FileSystem.deleteAsync(entry.uri, { idempotent: true }).catch(
          () => {}
        );
      }
      if ((await getOfflineSession())?.key === session.key)
        onSynced(entry.workOrderId);
    }
  } finally {
    synchronizing = false;
  }
}
