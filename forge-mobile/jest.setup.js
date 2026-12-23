/* global jest */
const { randomUUID } = require("node:crypto");

// The app gets this from expo-crypto, which needs a device.
if (!globalThis.crypto?.randomUUID) {
  Object.defineProperty(globalThis, "crypto", { configurable: true, value: { randomUUID } });
}

jest.mock("expo-haptics", () => ({
  impactAsync: jest.fn(),
  notificationAsync: jest.fn(),
  selectionAsync: jest.fn(),
  ImpactFeedbackStyle: {},
  NotificationFeedbackType: {},
}));
