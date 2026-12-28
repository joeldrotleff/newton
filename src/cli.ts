import { Command, EnumType } from "@cliffy/command";
import { HelpCommand } from "@cliffy/command/help";

import { buildLogCommand } from "./commands/build-log.ts";
import { buildCommand } from "./commands/build.ts";
import { cleanSimsCommand } from "./commands/clean-sims.ts";
import { completionsCommand } from "./commands/completions.ts";
import { createCommand } from "./commands/create.ts";
import { devicesCommand } from "./commands/devices.ts";
import { initCommand } from "./commands/init.ts";
import { lspCommand } from "./commands/lsp.ts";
import { openCommand } from "./commands/open.ts";
import { xcodeCommand } from "./commands/xcode.ts";
import { previewCommand } from "./commands/preview.ts";
import { runCommand } from "./commands/run.ts";
import { screenshotCommand } from "./commands/screenshot.ts";
import { recordCommand } from "./commands/record.ts";
import { simCreateCommand, simDeleteCommand } from "./commands/simulator-lifecycle.ts";
import { simsCommand } from "./commands/sims.ts";
import { teamsCommand } from "./commands/teams.ts";
import { testCommand } from "./commands/test.ts";

const VERSION = "0.1.0";

// Constrained enum types — cliffy validates the value and feeds them to shell completions.
const idiomType = new EnumType(["iphone", "ipad"]);
const platformType = new EnumType(["ios", "watchos", "macos"]);
const displayType = new EnumType(["inline", "open", "none"]);

type CliDependencies = {
  run: typeof runCommand;
  preview: typeof previewCommand;
};

// Subcommand option groups are inlined per-command rather than shared via helpers,
// because cliffy's deeply-generic Command type erases option types when threaded
// through helper functions, which silently breaks `.action()` typing.

export function buildCli(overrides: Partial<CliDependencies> = {}) {
  const run = overrides.run ?? runCommand;
  const preview = overrides.preview ?? previewCommand;

  return new Command()
    .name("newton")
    .version(VERSION)
    .description(
      "Apple platform toolkit: scaffold, build, and run iOS, watchOS, and macOS Xcode projects.",
    )
    .meta("Docs", "https://github.com/joeldrotleff/newton")
    .action(function () {
      this.showHelp();
    })
    //
    // init
    //
    .command(
      "init",
      new Command()
        .type("platform", platformType)
        .description("Create newton.json from the current Xcode project & simulator defaults.")
        .option("-f, --force", "Overwrite an existing newton.json")
        .option("--platform <platform:platform>", "Project platform", { default: "ios" })
        .example("Basic", "newton init")
        .example("Overwrite", "newton init --force")
        .example("watchOS project", "newton init --platform watchos")
        .action((options) => initCommand(options)),
    )
    //
    // create
    //
    .command(
      "create",
      new Command()
        .type("platform", platformType)
        .description(
          "Scaffold a new SwiftUI iOS, watchOS, or macOS project and write its Newton config.",
        )
        .arguments("<name:string>")
        .option("--platform <platform:platform>", "Target platform (ios, watchos, or macos)", {
          default: "ios",
        })
        .option("--output <path:file>", "Directory in which to create the project")
        .option("--bundle-id <id:string>", "Bundle identifier (e.g. com.acme.MyApp)")
        .option("--team-id <id:string>", "Apple Development team ID for code signing")
        .option("--no-team", "Skip development-team selection")
        .example("iOS quickstart", "newton create MyApp")
        .example("watchOS quickstart", "newton create MyApp --platform watchos")
        .example("macOS quickstart", "newton create MyApp --platform macos")
        .example("Custom bundle id", "newton create MyApp --bundle-id com.acme.MyApp")
        .example("No signing", "newton create MyApp --no-team")
        .action((options, name) => createCommand(name, options)),
    )
    //
    // sims
    //
    .command(
      "sims",
      new Command()
        .type("idiom", idiomType)
        .description(
          "List installed simulators for the configured platform and mark Newton's default choice.",
        )
        .option("--scheme <name:string>", "Use this scheme and its platform from newton.json")
        .option("--idiom <idiom:idiom>", "Filter to iphone or ipad simulators")
        .option(
          "--app-store <idiom:idiom>",
          "Filter to simulators whose screenshot resolution matches App Store Connect requirements",
        )
        .example("All simulators", "newton sims")
        .example("iPad only", "newton sims --idiom ipad")
        .action((options) => simsCommand(options)),
    )
    //
    // sim-create
    //
    .command(
      "sim-create",
      new Command()
        .description("Create one named iOS simulator and print its UDID as JSON.")
        .arguments("<name:string>")
        .option(
          "--device-type <name:string>",
          "Exact device type name or identifier (default: iPhone 17)",
        )
        .option(
          "--runtime <runtime:string>",
          "Exact iOS runtime name, version, or identifier (default: newest compatible)",
        )
        .example("Task simulator", 'newton sim-create "quest-ENG-123"')
        .example(
          "Pinned model and runtime",
          'newton sim-create "quest-ENG-123" --device-type "iPhone 17 Pro" --runtime 26.0',
        )
        .action((options, name) => simCreateCommand(name, options)),
    )
    //
    // sim-delete
    //
    .command(
      "sim-delete",
      new Command()
        .description("Delete one iOS simulator by exact name or UDID.")
        .arguments("<name-or-udid:string>")
        .example("Delete by task name", 'newton sim-delete "quest-ENG-123"')
        .example("Delete by UDID", "newton sim-delete 00000000-0000-0000-0000-000000000000")
        .action((_options, nameOrUdid) => simDeleteCommand(nameOrUdid)),
    )
    //
    // clean-sims
    //
    .command(
      "clean-sims",
      new Command()
        .description("Delete unavailable (orphaned) simulators or all simulators on a runtime.")
        .option(
          "--runtime <version:string>",
          "Delete only simulators on this runtime (e.g. iOS-17-5)",
        )
        .example("Cleanup orphans", "newton clean-sims")
        .example("Clean by runtime", "newton clean-sims --runtime iOS-17-5")
        .action((options) => cleanSimsCommand(options)),
    )
    //
    // devices
    //
    .command(
      "devices",
      new Command()
        .description(
          "List connected physical iPhone, iPad, and Apple Watch devices visible to Xcode.",
        )
        .action(() => devicesCommand()),
    )
    //
    // teams
    //
    .command(
      "teams",
      new Command()
        .description("List local Apple Development signing teams discovered from certificates.")
        .action(() => teamsCommand()),
    )
    //
    // xcode
    //
    .command(
      "xcode",
      new Command()
        .description("Open the configured Xcode project/workspace in Xcode.")
        .action(() => xcodeCommand()),
    )
    //
    // open
    //
    .command(
      "open",
      new Command()
        .description("Open an HTTP(S) link in a currently booted simulator.")
        .arguments("<link:string>")
        .example("Open universal link", "newton open https://staging.sign-in.quest/XXujr66OeXY")
        .action((_options, link) => openCommand(link)),
    )
    //
    // build
    //
    .command(
      "build",
      new Command()
        .type("idiom", idiomType)
        .description("Build the configured scheme for its Apple platform destination.")
        .option("--scheme <name:string>", "Use this scheme and its platform from newton.json")
        // Removed flag, kept hidden so we can explain its removal instead of "unknown option".
        .option("--configuration <name:string>", "Removed; the scheme decides its configuration.", {
          hidden: true,
        })
        .option("--sim <name:string>", "Exact simulator name")
        .option("--udid <id:string>", "Exact simulator UDID")
        .option("--idiom <idiom:idiom>", "Device idiom (iphone or ipad) for simulator selection")
        .option(
          "--app-store <idiom:idiom>",
          "Pick a simulator whose resolution matches App Store Connect screenshot requirements",
        )
        .option("--device [name:string]", "Build for a connected device (optional name)")
        .option(
          "-D, --define <name:string>",
          "Swift compile-time conditional (repeatable). Equivalent to swiftc -D <name>.",
          { collect: true },
        )
        .option("--verbose", "Print verbose xcodebuild output")
        .example("Build for sim", "newton build")
        .example("Build for device", "newton build --device")
        .example("Active compile flag", "newton build -D LOCALHOST_BACKEND")
        .action((options) => buildCommand(options)),
    )
    //
    // test
    //
    .command(
      "test",
      new Command()
        .type("idiom", idiomType)
        .description("Run the configured scheme's tests on a simulator or connected device.")
        .option("--scheme <name:string>", "Use this scheme and its platform from newton.json")
        .option("--sim <name:string>", "Exact simulator name")
        .option("--udid <id:string>", "Exact simulator UDID")
        .option("--idiom <idiom:idiom>", "Device idiom (iphone or ipad) for simulator selection")
        .option(
          "--app-store <idiom:idiom>",
          "Pick a simulator whose resolution matches App Store Connect screenshot requirements",
        )
        .option("--device [name:string]", "Test on a connected device (optional name)")
        .option(
          "-D, --define <name:string>",
          "Swift compile-time conditional (repeatable). Equivalent to swiftc -D <name>.",
          { collect: true },
        )
        .option("--verbose", "Print verbose xcodebuild output")
        .example("Test on default sim", "newton test")
        .example("Test on iPad sim", "newton test --idiom ipad")
        .example("Active compile flag", "newton test -D LOCALHOST_BACKEND")
        .action((options) => testCommand(options)),
    )
    //
    // build-log
    //
    .command(
      "build-log",
      new Command()
        .description("Open the latest Newton xcodebuild log in $VISUAL, $EDITOR, or nvim.")
        .example("Open latest build log", "newton build-log")
        .action(() => buildLogCommand()),
    )
    //
    // run
    //
    .command(
      "run",
      new Command()
        .type("idiom", idiomType)
        .description("Build and launch the app on its configured Apple platform.")
        .arguments("[appArgs...:string]")
        .option("--scheme <name:string>", "Use this scheme and its platform from newton.json")
        // Removed flag, kept hidden so we can explain its removal instead of "unknown option".
        .option("--configuration <name:string>", "Removed; the scheme decides its configuration.", {
          hidden: true,
        })
        .option("--sim <name:string>", "Exact simulator name")
        .option("--udid <id:string>", "Exact simulator UDID")
        .option("--idiom <idiom:idiom>", "Device idiom (iphone or ipad) for simulator selection")
        .option(
          "--app-store <idiom:idiom>",
          "Pick a simulator whose resolution matches App Store Connect screenshot requirements",
        )
        .option("--device [name:string]", "Run on a connected device (optional name)")
        .option("--detach", "Launch the app and exit without streaming logs")
        .option("--log-level <level:string>", "os_log level filter (e.g. debug, info)")
        .option("--log-filter <predicate:string>", "os_log NSPredicate filter")
        .option(
          "-D, --define <name:string>",
          "Swift compile-time conditional (repeatable). Equivalent to swiftc -D <name>.",
          { collect: true },
        )
        .option("--verbose", "Print verbose xcodebuild output")
        .example("Run on default sim", "newton run")
        .example("Run detached", "newton run --detach")
        .example("Run on device", "newton run --device")
        .example("Pass app arguments", "newton run -- -LocalTestMode YES")
        .example("Active compile flag", "newton run -D LOCALHOST_BACKEND")
        .example("Run an alternate scheme", "newton run --device --scheme QuestDev")
        .example("Run a watch scheme", "newton run --scheme MyWatchApp --device --detach")
        .action(function (options, ...appArgs) {
          return run(options, [...appArgs, ...this.getLiteralArgs()]);
        }),
    )
    //
    // record
    //
    .command(
      "record",
      new Command()
        .type("idiom", idiomType)
        .description("Record video from the selected simulator. Press Ctrl-C to stop.")
        .option("--scheme <name:string>", "Use this scheme and its platform from newton.json")
        .option("--sim <name:string>", "Simulator name")
        .option("--udid <id:string>", "Simulator UDID")
        .option("--idiom <idiom:idiom>", "Device idiom (iphone or ipad) for simulator selection")
        .option("--output <path:file>", "Output video file path")
        .option("--duration <seconds:number>", "Stop recording after this many seconds")
        .example("Record until Ctrl-C", "newton record")
        .example("Record for 10 seconds", "newton record --duration 10 --output demo.mov")
        .action((options) => recordCommand(options)),
    )
    //
    // screenshot
    //
    .command(
      "screenshot",
      new Command()
        .type("idiom", idiomType)
        .type("display", displayType)
        .description("Capture a screenshot from the selected simulator.")
        .option("--scheme <name:string>", "Use this scheme and its platform from newton.json")
        .option("--sim <name:string>", "Simulator name")
        .option("--udid <id:string>", "Simulator UDID")
        .option("--idiom <idiom:idiom>", "Device idiom (iphone or ipad) for simulator selection")
        .option(
          "--app-store <idiom:idiom>",
          "Pick a simulator whose resolution matches App Store Connect screenshot requirements",
        )
        .option("--output <path:file>", "Output file path")
        .option("--display <mode:display>", "How to display the screenshot", {
          default: "none" as const,
        })
        .option("--inline-width <columns:number>", "Terminal columns for inline image display")
        .example("Save to disk", "newton screenshot --output shot.png")
        .example("Inline preview", "newton screenshot --display inline")
        .action((options) => screenshotCommand(options)),
    )
    //
    // preview
    //
    .command(
      "preview",
      new Command()
        .type("idiom", idiomType)
        .type("display", displayType)
        .description(
          'Capture an app-registered SwiftUI preview by name as a simulator screenshot. Requires DEBUG app-side code: read UserDefaults(key: "NewtonPreview") and route to a view that renders the named preview. See the README for a full setup guide.',
        )
        .arguments("<name:string> [appArgs...:string]")
        .option("--scheme <name:string>", "Use this scheme and its platform from newton.json")
        .option("--sim <name:string>", "Exact simulator name")
        .option("--udid <id:string>", "Exact simulator UDID")
        .option("--idiom <idiom:idiom>", "Device idiom (iphone or ipad) for simulator selection")
        .option(
          "--app-store <idiom:idiom>",
          "Pick a simulator whose resolution matches App Store Connect screenshot requirements",
        )
        .option("--output <path:file>", "Output screenshot file path")
        .option("--display <mode:display>", "How to display the screenshot", {
          default: "inline" as const,
        })
        .option(
          "--inline-width <columns:number>",
          "Terminal columns for inline image display (default: 18)",
        )
        .option("--open-simulator", "Reveal Simulator.app; previews run headlessly by default")
        .option("--delay <seconds:number>", "Seconds to wait after launch before capturing", {
          default: 2,
        })
        .option("--verbose", "Print verbose xcodebuild output")
        .example("Capture named preview", 'newton preview "Basic Chat Screen"')
        .example("Resize inline image", 'newton preview "Basic Chat Screen" --inline-width 60')
        .example("Open in viewer", 'newton preview "Basic Chat Screen" --display open')
        .example(
          "Save to disk without inline renderer",
          'newton preview "Basic Chat Screen" --output preview.png --display none',
        )
        .action(function (options, name, ...appArgs) {
          return preview(name, options, [...appArgs, ...this.getLiteralArgs()]);
        }),
    )
    //
    // lsp
    //
    .command(
      "lsp",
      new Command()
        .description("Generate SourceKit-LSP support files via xcode-build-server.")
        .example("Generate LSP files", "newton lsp")
        .action(() => lspCommand()),
    )
    //
    // help / completions (built-in)
    //
    .command("help", new HelpCommand().global())
    .command("completions", completionsCommand());
}

export async function runCli(args: string[]): Promise<void> {
  await buildCli().parse(args);
}
