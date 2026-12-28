import { Table } from "@cliffy/table";
import { isAppStoreCompatible, listSimulators, resolveSimulator } from "../ios/simulator.ts";
import { loadSchemeConfig } from "../ios/config.ts";
import { SimsCliOptions } from "./options.ts";

// Lists simulators for the configured platform and marks Newton's default choice.
export async function simsCommand(opts: SimsCliOptions): Promise<void> {
  const config = await loadSchemeConfig(opts.scheme);
  const platform = config.platform === "watchos" ? "watchos" : "ios";
  const devices = await listSimulators(platform);
  // Mirror resolveSimulator's selection so the '*' marker matches what `run` would launch.
  const selected = await resolveSimulator({
    platform,
    idiom: opts.idiom,
    appStore: opts.appStore,
    preferred: config.preferredSimulator,
  }).catch(() => undefined);

  new Table()
    .header(["Default", "App Store", "Name", "Runtime", "UDID", "State"])
    .body(devices.map((device) => [
      selected?.udid === device.udid ? "*" : "",
      isAppStoreCompatible(device) ? "yes" : "",
      device.name,
      device.runtimeVersion,
      device.udid,
      device.state,
    ]))
    .padding(2)
    .render();
}
