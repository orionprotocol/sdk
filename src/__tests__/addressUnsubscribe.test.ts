import WebSocket from 'isomorphic-ws';
import { AggregatorWS, SubscriptionType } from '../services/Aggregator/ws/index.js';

jest.mock('isomorphic-ws', () => ({
  __esModule: true,
  default: class MockWebSocket {
    static OPEN = 1;
    static instances: MockWebSocket[] = [];
    readyState = 0;
    sent: string[] = [];
    onopen?: () => void;
    onclose?: () => void;

    constructor() {
      MockWebSocket.instances.push(this);
    }

    send(message: string) {
      this.sent.push(message);
    }

    open() {
      this.readyState = 1;
      this.onopen?.();
    }

    close() {
      this.readyState = 3;
      this.onclose?.();
    }
  },
}));

type MockSocket = { sent: string[]; open(): void; close(): void };
const sockets = (WebSocket as unknown as { instances: MockSocket[] }).instances;
const address = '0x0000000000000000000000000000000000000001';
const otherAddress = '0x0000000000000000000000000000000000000002';
const type = SubscriptionType.ADDRESS_UPDATES_SUBSCRIBE;

describe('AggregatorWS address unsubscription', () => {
  let aggregator: AggregatorWS;
  const socket = (index: number) => {
    const current = sockets[index];
    if (!current) throw new Error('Missing mock socket');
    return current;
  };

  beforeEach(() => {
    sockets.length = 0;
    jest.useFakeTimers();
    aggregator = new AggregatorWS('ws://localhost');
  });

  afterEach(() => {
    aggregator.destroy();
    jest.useRealTimers();
  });

  const subscribe = (payload: string) => aggregator.subscribe(type, { payload, callback: jest.fn() });
  const messages = (index: number) => socket(index).sent.map((message) => JSON.parse(message));

  test('cancels by returned UUID and does not restore the wallet after reconnect', () => {
    const id = subscribe(address);
    subscribe(otherAddress);
    socket(0).open();
    aggregator.unsubscribe(id);
    expect(aggregator.subscriptions[type]?.[id]).toBeUndefined();
    expect(messages(0)).toContainEqual({ T: 'u', S: address });

    socket(0).close();
    socket(1).open();
    expect(messages(1)).not.toContainEqual(expect.objectContaining({ T: type, S: address }));
    expect(messages(1)).toContainEqual(expect.objectContaining({ T: type, S: otherAddress }));
  });

  test('accepts the original UUID after a reconnect replaces it', () => {
    const original = subscribe(address);
    socket(0).open();
    socket(0).close();
    socket(1).open();
    const current = aggregator.getNewestSubscriptionId(original);
    expect(current).not.toBe(original);
    aggregator.unsubscribe(original);
    expect(aggregator.subscriptions[type]?.[current]).toBeUndefined();
    expect(messages(1)).toContainEqual({ T: 'u', S: address });
  });

  test('keeps legacy wallet-address cancellation and removes all registrations for that wallet', () => {
    const first = subscribe(address);
    const second = subscribe(address);
    const unrelated = subscribe(otherAddress);
    socket(0).open();
    aggregator.unsubscribe(address);
    expect(aggregator.subscriptions[type]?.[first]).toBeUndefined();
    expect(aggregator.subscriptions[type]?.[second]).toBeUndefined();
    expect(aggregator.subscriptions[type]?.[unrelated]).toBeDefined();
    expect(messages(0)).toContainEqual({ T: 'u', S: address });
  });
});
