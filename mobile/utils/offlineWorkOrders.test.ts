import { afterEach, beforeEach, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import {
  getFieldQueue,
  queueFieldChange,
  queueFieldPhoto,
  syncFieldQueue
} from './offlineWorkOrders';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('./offlineSession', () => ({
  getOfflineSession: async () => ({
    key: 'test-account',
    companyId: '5',
    token: 'test-token',
    url: 'https://atlas.test/'
  })
}));
jest.mock('expo-file-system', () => ({
  documentDirectory: 'file:///documents/',
  copyAsync: jest.fn(async () => {}),
  getInfoAsync: jest.fn(async () => ({ exists: true })),
  deleteAsync: jest.fn(async () => {})
}));

const originalFetch = global.fetch;
const json = (body: unknown) => ({ ok: true, json: async () => body });
const completion = {
  status: 'COMPLETE' as const,
  feedback: 'Pump inspected',
  signature: null
};
const open = { status: 'OPEN' as const, feedback: null, signature: null };

beforeEach(async () => {
  await AsyncStorage.clear();
});
afterEach(() => {
  global.fetch = originalFetch;
});

it('persists successive readings and synchronizes them before the work order closes', async () => {
  let order = open;
  let task = { id: 2, value: '12', notes: null };
  const writes: string[] = [];
  global.fetch = jest.fn(async (url: string, init: RequestInit) => {
    const path = String(url);
    if (init?.method === 'PATCH') {
      writes.push(path.split('atlas.test/')[1]);
      const body = JSON.parse(String(init.body));
      if (path.endsWith('tasks/2')) task = { ...task, ...body };
      else order = body;
    }
    return json(
      path.includes('/tasks/') && init?.method !== 'PATCH' ? [task] : order
    );
  }) as unknown as typeof fetch;
  for (const value of ['13', '14']) {
    await queueFieldChange(1, {
      kind: 'task',
      taskId: 2,
      before: { value: '12' },
      after: { value }
    });
  }
  await queueFieldChange(1, {
    kind: 'status',
    before: open,
    after: completion
  });
  expect(await getFieldQueue()).toHaveLength(3);
  await syncFieldQueue(jest.fn());
  expect(writes).toEqual(['tasks/2', 'tasks/2', 'work-orders/1/change-status']);
  expect(task.value).toBe('14');
  expect(order).toEqual(completion);
  expect(await getFieldQueue()).toEqual([]);
});

it('checks for a previously accepted photo after losing the upload response', async () => {
  const task = { id: 2, images: [] as { name: string }[] };
  const requests = jest.fn(async (_url: string, init: RequestInit) => {
    if (init.method === 'POST') {
      const queued = (await getFieldQueue())[0];
      if (queued.kind !== 'photo') throw new Error('Expected photo');
      task.images.push({ name: queued.name });
      throw new TypeError('Network request failed');
    }
    return json([task]);
  });
  global.fetch = requests as unknown as typeof fetch;

  await queueFieldPhoto(1, 2, 'file:///cache/source.jpg', 'image/jpeg');
  expect(FileSystem.copyAsync).toHaveBeenCalled();
  await syncFieldQueue(jest.fn());
  expect(await getFieldQueue()).toHaveLength(1);
  await syncFieldQueue(jest.fn());
  expect(
    requests.mock.calls.filter(([, init]) => init.method === 'POST')
  ).toHaveLength(1);
  expect(await getFieldQueue()).toEqual([]);
  expect(FileSystem.deleteAsync).toHaveBeenCalled();
});

it('keeps a conflicting task and does not close its work order', async () => {
  const requests = jest.fn(async () => json([{ id: 2, value: '15' }]));
  global.fetch = requests as unknown as typeof fetch;
  await queueFieldChange(1, {
    kind: 'task',
    taskId: 2,
    before: { value: '12' },
    after: { value: '13' }
  });
  await queueFieldChange(1, {
    kind: 'status',
    before: open,
    after: completion
  });
  await syncFieldQueue(jest.fn());
  expect(requests).toHaveBeenCalledTimes(1);
  const queue = await getFieldQueue();
  expect(queue).toHaveLength(2);
  expect(queue[0].blocked).toBe(true);
});

it('does not close the same work order again after losing the response', async () => {
  let order = open;
  const requests = jest.fn(async (_url: string, init: RequestInit) => {
    if (init.method === 'PATCH') {
      order = JSON.parse(String(init.body));
      throw new TypeError('Network request failed');
    }
    return json(order);
  });
  global.fetch = requests as unknown as typeof fetch;
  await queueFieldChange(1, {
    kind: 'status',
    before: open,
    after: completion
  });
  await syncFieldQueue(jest.fn());
  expect(await getFieldQueue()).toHaveLength(1);
  await syncFieldQueue(jest.fn());
  expect(
    requests.mock.calls.filter(([, init]) => init.method === 'PATCH')
  ).toHaveLength(1);
  expect(await getFieldQueue()).toEqual([]);
});
