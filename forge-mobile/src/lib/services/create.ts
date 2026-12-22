import { createDemoServices } from "../demo/services";
import { readLiveConfig } from "../live/config";
import { createLiveServices } from "../live/services";
import type { Services } from "./types";

export function createServices(): Services {
  const config = readLiveConfig();
  return config ? createLiveServices(config) : createDemoServices();
}
