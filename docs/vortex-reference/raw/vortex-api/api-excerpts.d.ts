// Excerpts from vortex-api lib/api.d.ts (Nexus-Mods/vortex-api @ 6b9040d, 2026-07-14, package v2.3.0-beta.1).
// That repo is archived; current types ship as npm @nexusmods/vortex-api (Vortex 2.2+). Verbatim, selection only.

declare interface IGame extends ITool {
    /**
     * determine the default directory where mods for this game
     * should be stored.
     *
     * If this returns a relative path then the path is treated as relative
     * to the game installation directory. Simply return a dot ( () => '.' )
     * if mods are installed directly into the game directory
     *
     * @param gamePath path where the game is installed
     *
     * @memberOf IGame
     */
    queryModPath: (gamePath: string) => string;
    /**
     * use instead of queryPath for simpler specification of search arguments.
     *
     * Each store key accepts:
     * - a string (treated as an app ID): `{ steam: "2870" }`
     * - a single query object: `{ steam: { id: "2870" } }`
     * - an array of query objects: `{ steam: [{ id: "2870" }] }`
     *
     * Consumers should pass the per-store value through
     * `normalizeStoreQuery` rather than branching on the three forms by hand.
     */
    queryArgs?: {
        [storeId: string]: IQueryArgEntry;
    };
    /**
     * returns all directories where mods for this game
     * may be stored as a dictionary of type to (absolute) path.
     *
     * Do not implement this in your game extension, the function
     * is added by vortex itself
     *
     * @param gamePath path where the game is installed
     *
     * @memberOf IGame
     */
    getModPaths?: (gamePath: string) => {
        [typeId: string]: string;
    };
    /**
     * intended to be used by game extensions to provide custom functionality
     *  to resolve a game's version when the game executable's version attribute
     *  is incorrect, which is often the case with games that are still in early
     *  access - an example of this is Blade and Sorcery which uses a different
     *  versioning system internally.
     *
     * @param gamePath path where the game is installed
     * @param exePath relative (to gamePath) path to the discovered exe
     *
     * @returns the game's version
     *
     * @memberof IGame
     */
    getGameVersion?: (gamePath: string, exePath: string) => PromiseLike<string>;
    /**
     * use this to determine the version of this game installed on the system
     *
     * Do not implement this in your game extension, the function is added by vortex itself
     */
    getInstalledVersion?: (discovery: IDiscoveryResult) => Promise_2<string>;
    /**
     * Determine whether the game needs to be executed via a launcher, like Steam or EpicGamesLauncher
     *
     * If this returns a value, Vortex will use appropriate code for that launcher
     * "launcher" in the returned object is the id of the store to use to launch the game, whether
     * addInfo is required and what it needs to contain depends on the store.
     * For steam you can leave addInfo undefined, for the epic game store it has to be a string with
     * the application id (same id used to discover the game)
     *
     * For the windows store it has to be an object with this structure:
     * {
     *   appId: <application id>,
     *   parameters: [
     *     { appExecName: <starter id> },
     *   ],
     * }
     * The starter id can be found by looking at the appxmanifest.xml file found in
     * the game directory. Look for the Id attribute in the <Application> tag.
     * If there are multiple <Application> tags, pick the one you actually want Vortex to start.
     *
     * @param gamePath path where the game is installed.
     * @param store id of the store the game was detected through
     *
     */
    requiresLauncher?: (gamePath: string, store?: string) => Promise_2<{
        launcher: string;
        addInfo?: any;
    }>;
    /**
     * returns the mod type extensions applicable to this game (all
     * mod types except the default
     *
     * Do not implement this in your game extension, this is added
     * by vortex
     *
     * @type {IModTypeExtension[]}
     * @memberof IGame
     */
    modTypes?: IModType[];
    /**
     * list of tools that support this game
     *
     * @memberOf IGame
     */
    supportedTools?: ITool[];
    /**
     * path to the game extension and assets included with it. This is automatically
     * set on loading the extension and and pre-set value is ignored
     *
     * @type {string}
     * @memberOf IGame
     */
    extensionPath?: string;
    /**
     * whether to merge mods in the destination directory or put each mod into a separate
     * dir.
     * Example: say queryModPath returns 'c:/awesomegame/mods' and you install a mod named
     *          'crazymod' that contains one file named 'crazytexture.dds'. If mergeMods is
     *          true then the file will be placed as c:/awesomegame/mods/crazytexture.dds.
     *          If mergeMods is false then it will be c:/awesomegame/mods/crazymod/crazytexture.dds.
     *
     * Note: For many games the mods are already packaged in such a way that the mod has an
     *       additional subdirectory. In games where this is the standard, mergeMods should be true,
     *       otherwise Vortex would be introducing one more directory level.
     * Note: This should be considered together with "stop folder" handling: If the installer has
     *       stop folders set up for a game it will attempt to eliminate "unnecessary" sub
     *       directories from the mod package.
     * TODO The name "mergeMods" is horrible since we also talk about "merging" in the context of
     *      combining individual files (archives) during mod deployment which is independent of this
     */
    mergeMods?: boolean | ((mod: IMod) => string);
    /**
     * determines if a file is to be merged with others with the same path, instead of the
     * highest-priority one being used. This only works if support for repackaging the file type
     * is available
     */
    mergeArchive?: (filePath: string) => boolean;
    /**
     * Optional setup function. If this game requires some form of setup before it can be modded
     * (like creating a directory, changing a registry key, ...) do it here. It will be called
     * every time before the game mode is activated.
     */
    setup?: (discovery: IDiscoveryResult) => Promise_2<void>;
    /**
     * additional details about the game that may be used by extensions. Some extensions may work
     * better/offer more features if certain details are provided but they are all optional.
     * Extensions should do their best to work without these details, even if it takes more work
     * (during development and potentially at runtime)
     */
    details?: {
        [key: string]: any;
    };
    /**
     * declares this game compatible or incompatible with a certain feature. If not specified, a
     * sensible default will be assumed for each game.
     * So for example if you know the game won't support symbolic links but Vortex offers it by
     * default, you can set "{ compatible: { symlinks: false } }" so Vortex won't offer the feature.
     * You will have to investigate or ask for the possible ids though. Since we will be introducing
     * new "gates" over time and so may extensions, it's not practical (at least at this time) to
     * maintain a list.
     */
    compatible?: {
        [key: string]: boolean;
    };
    /**
     * set to name of the contributor that added support for this game. For officialy supported
     * games this is undefined
     */
    contributed?: string;
    /**
     * set to true if support for this game has been fully tested
     */
    final?: boolean;
    /**
     * contains the version of the game extension
     */
    version?: string;
    /**
     * if true, empty directories are cleaned up during deployment.
     * Right now this defaults to false if mergeMods is true, this defaults to true if mergeMods
     * is false or a function.
     * The reason being that otherwise we would be leaving empty directories every time a mod gets
     * disabled or the deployment name changes.
     * Users can also manually force the cleanup for all games.
     */
    requiresCleanup?: boolean;
    /**
     * decides how Vortex decides which empty directories to clean.
     * With 'tag' (default) we put a dummy file into each directory created by Vortex and only
     *   those get removed during purge (or after deployment if requiresCleanup is enabled)
     * With 'all' Vortex will simply clean up all empty directories, whether Vortex created them
     *   or not. In some (unusual) cases this may break mods
     */
    directoryCleaning?: DirectoryCleaningMode;
    /**
     * list of game ids. If one of the games listed here is discovered in the same location as this
     * extension they get disabled.
     * This allows third-party extensions or total conversions to take precedence over the original
     * they're replacing
     */
    overrides?: string[];
    /**
     * if set this function is always called before automatic deployment and it will be delayed
     * until the promise resolves.
     * This can be used if the deployment process is very slow and/or involves user interaction
     * (e.g. through will-deploy/did-deploy event handlers) to prevent managament becoming impractical
     * due to automated deployment constantly requiring attention.
     *
     * Once the promise resolves the mods as enabled at that time will be deployed, so for example
     * if the user enabled a mod while this promise is pending, that mod will be deployed.
     */
    deploymentGate?: () => Promise_2<void>;
}

declare interface ITool {
    /**
     * internal name of the tool
     *
     * @type {string}
     */
    id: string;
    /**
     * human readable name used in presentation to the user
     *
     * @type {string}
     */
    name: string;
    /**
     * short/abbreviated variant of the name, still intended for presentation to the user
     * this is used when available space is limited. Try to keep it below 8 characters
     * (there is no fixed limit but layout may break if this is too long)
     * If none is set, falls back to name
     */
    shortName?: string;
    /**
     * path to the image that is to be used as the logo for this tool.
     * Please note: The logo should be easily recognizable and distinguishable from
     * other tools.
     * For game logos consider this:
     *  - it is especially important to consider distinguishability between different
     *    games of the same series.
     *  - Preferably the logo should *not* contain the game name because Vortex will display
     *    the name as text near the logo. This way the name can be localised.
     *  - Background should be transparent. The logo will be resized preserving aspect
     *    ratio, the canvas has a 2:3 (portrait) ratio (400x600). This image also serves
     *    as the offline fallback for the game tile on the Games page (which otherwise
     *    uses the Nexus tile.jpg), so authoring it at 2:3 avoids an awkward crop.
     *
     * @type {string}
     */
    logo?: string;
    /**
     * determine installation path of this tool/game
     * This function should return quickly and, if it returns a value,
     * it should definitively be the valid tool/game path. Usually this function
     * will query the path from the registry or from steam.
     * This function may return a promise and it should do that if it's doing I/O
     *
     * This may be left undefined but then the location for the tool/game can only be set
     * manually
     */
    queryPath?: () => string | Promise_2<string | IGameStoreEntry>;
    /**
     * return the path of the tool executable relative to the tool base path,
     * i.e. binaries/UT3.exe or TESV.exe
     * This is a function so that you can return different things based on
     * the operating system for example but be aware that it will be evaluated at
     * application start and only once, so the return value can not depend on things
     * that change at runtime.
     *
     * Optional: Game extensions are free to ignore the parameter and they have
     *   to work if the parameter is undefined.
     *   executable will be called with the parameter set at the time the game is discovered.
     *   If there are multiple versions of the game with different executables, it can return
     *   the correct executable based on the variant installed.
     *   This is a synchronous function so game extensions will probably want to use something
     *   like fs.statSync to text for file existance
     */
    executable: (discoveredPath?: string) => string;
    /**
     * list of files that have to exist in the directory of this tool.
     * This is used by the discovery to identify the tool/game. Vortex will only accept
     * a directory as the tool directory if all these files exist.
     * Please make sure the files listed here uniquely identify the tool, something
     * like 'rpg_rt.exe' would not suffice (rpg_rt.exe is the binary name of a game
     * engine and appears in many games).
     *
     * Please specify as few files as possible, the more files specified here the slower
     * the discovery will be.
     *
     * Each file can be specified as a relative path (i.e. binaries/UT3.exe), the path
     * is then assumed to be relative to the base directory of the application. It's important
     * this is the case so that Vortex can correctly identify the base directory.
     *
     * You can actually use a directory name for this as well.
     *
     * Prefer to NOT use executables because those will differ between operating systems
     * so if the tool/game is multi-platform better use a data file.
     *
     * @type {string[]}
     */
    requiredFiles: string[];
    /**
     * list of parameters to pass to the tool
     *
     * @type {string[]}
     * @memberOf ITool
     */
    parameters?: string[];
    /**
     * variables to add to the environment when starting this exe. These are in addition to
     * (and replacing) existing variables that would be passed automatically.
     */
    environment?: {
        [key: string]: string;
    };
    /**
     * if true, the tool is expected to be installed relative to the game directory. Otherwise
     * the tool will be detected anywhere on the disk.
     */
    relative?: boolean;
    /**
     * if true, the tool will be run inside a shell
     */
    shell?: boolean;
    /**
     * if true, running this tool will block any other applications be run from vortex until it's
     * done. Defaults to false
     */
    exclusive?: boolean;
    /**
     * if set to true the process tool will be launched detached, that is: not part of Vortex's
     * process hierarchy
     */
    detach?: boolean;
    /**
     * if this tool is installed, use it as the primary tool (unless the user has manually set a
     * primary of course)
     * If multiple tools with this flag are installed it's effectively random which one gets picked,
     * we make no promises on any kind of consistency
     */
    defaultPrimary?: boolean;
    /**
     * what to do with Vortex when starting the tool. Default is to do nothing. 'hide' will minimize
     * Vortex and 'close' will make Vortex quit as soon as the tool is started.
     */
    onStart?: "hide" | "hide_recover" | "close";
}

declare interface IDiscoveryResult {
    path?: string;
    pathSetManually?: boolean;
    store?: string;
    tools?: {
        [id: string]: IDiscoveredTool;
    };
    environment?: {
        [key: string]: string;
    };
    hidden?: boolean;
    id?: string;
    name?: string;
    shortName?: string;
    executable?: string;
    parameters?: string[];
    logo?: string;
    extensionPath?: string;
    mergeMods?: boolean;
    shell?: boolean;
}

declare interface IGameStoreEntry {
    appid: string;
    name: string;
    gamePath: string;
    gameStoreId: string | undefined;
    priority?: number;
    lastUpdated?: Date;
    lastUser?: string;
}

declare type IQueryArgEntry = string | IStoreQuery | IStoreQuery[];

declare interface IStoreQuery {
    id?: string;
    name?: string;
    prefer?: number;
}

declare class GameStoreHelper {
    private mApi;
    private mStores;
    private mStoresDict;
    getGameStore(storeId: string): IGameStore | undefined;
    isGameInstalled(id: string, storeId?: string): Bluebird<string | undefined>;
    isGameStoreInstalled(storeId: string): Bluebird<boolean>;
    registryLookup(lookup: string): Bluebird<IGameStoreEntry>;
    find: (query: {
        [storeId: string]: IQueryArgEntry;
    }) => Bluebird<IGameStoreEntry[]>;
    findByName(name: string | string[], storeId?: string): Bluebird<IGameStoreEntry>;
    findByAppId(appId: string | string[], storeId?: string): Bluebird<IGameStoreEntry>;
    launchGameStore(api: IExtensionApi, gameStoreId: string, parameters?: string[], askConsent?: boolean): Bluebird<void>;
    identifyStore: (gamePath: string) => Bluebird<string>;
    reloadGames(api?: IExtensionApi): Bluebird<void>;
    /**
     * @returns list of stores, sorted by priority
     */
    storeIds(): IGameStore[];
    private isStoreRunning;
    private validInput;
    private getStores;
    /**
     * Returns a store entry for a specified pattern.
     * @param searchType dictates which functor we execute.
     * @param pattern the pattern we're looking for.
     * @param storeId optional parameter used when trying to query a specific store.
     */
    private findGameEntry;
}

declare function normalizeStoreQuery(raw: IQueryArgEntry | undefined): IStoreQuery[];

declare type TestSupported = (files: string[], gameId: string, archivePath?: string, details?: ITestSupportedDetails) => PromiseLike<ISupportedResult>;

declare interface ISupportedResult {
    supported: boolean;
    requiredFiles: string[];
}

declare interface ITestSupportedDetails {
    hasXmlConfigXML?: boolean;
    hasCSScripts?: boolean;
}

declare type InstallFunc = (files: string[], destinationPath: string, gameId: string, progressDelegate: ProgressDelegate, choices?: IChoiceType, unattended?: boolean, archivePath?: string, options?: IInstallationDetails) => PromiseLike<IInstallResult>;

declare interface IInstallationDetails {
    hasInstructionsOverrideFile?: boolean;
    modReference?: IModReference;
    hasXmlConfigXML?: boolean;
    hasCSScripts?: boolean;
    isTrusted?: boolean;
}

declare interface IInstallResult {
    instructions: IInstruction[];
}

declare interface IInstruction {
    type: InstructionType;
    path?: string;
    source?: string;
    destination?: string;
    section?: string;
    key?: string;
    value?: any;
    submoduleType?: string;
    data?: string | Buffer;
    rule?: IRule;
}

declare type InstructionType = "copy" | "mkdir" | "submodule" | "generatefile" | "iniedit" | "unsupported" | "attribute" | "setmodtype" | "error" | "rule";

declare interface IModType {
    typeId: string;
    priority: number;
    isSupported: (gameId: string) => boolean;
    getPath: (game: IGame) => string;
    test: (installInstructions: IInstruction[]) => Promise_2<boolean>;
    options: IModTypeOptions;
}

declare interface IModTypeOptions {
    mergeMods?: boolean | ((mod: IMod) => string);
    name?: string;
    customDependencyManagement?: boolean;
    deploymentEssential?: boolean;
    noConflicts?: boolean;
}

declare function declareInstallers(context: IExtensionContext, gameId: string, specs: readonly IInstallerSpec[]): void;

declare function makeInstallerFromSpec(spec: IInstallerSpec, gameId: string): {
    testSupported: TestSupported;
    install: (files: string[]) => Promise<IInstallResult>;
};

declare interface IInstallerSpec {
    id: string;
    priority: number;
    modType?: string;
    match: IInstallerMatch;
    install: IInstallerInstall;
}

declare type IInstallerMatch = {
    kind: "extensions";
    list: readonly string[];
    mode: InstallerMatchMode;
} | {
    kind: "regex";
    patterns: readonly RegExp[];
    mode: InstallerMatchMode;
} | {
    kind: "filename";
    names: readonly string[];
    mode: InstallerMatchMode;
}
/** Any file matches any of `game.details.stopPatterns` for the active game. */
| {
    kind: "stopPatterns";
}
/** Escape hatch: caller-supplied predicate over the (raw) file list. */
| {
    kind: "custom";
    predicate: (files: string[]) => boolean;
};

declare type InstallerMatchMode = "any" | "all";

declare interface IInstallerInstall {
    /**
     * If true and the archive wraps everything in a single top-level directory,
     * that directory is stripped from destination paths so the mod stages at
     * game root rather than inside the wrapper.
     */
    stripCommonRoot: boolean;
}

declare function compileStopPatterns(patterns: readonly string[]): RegExp[];

declare interface ILoadOrderGameInfo {
    gameId: string;
    /**
     * Defaults to true unless specified otherwise.
     * Will add a checkbox for each load order entry.
     * The checkboxes will control the LO entry's "enabled" property.
     */
    toggleableEntries?: boolean;
    /**
     * Defaults to true unless specified otherwise.
     *  The load order will get cleared upon purge by default.
     * Set this to false if you want to preserve the load order.
     */
    clearStateOnPurge?: boolean;
    /**
     * Extension developers are able to provide usage instructions to be displayed
     *  in the load order page alongside the load order panel.
     *  Default instructions will be provided if custom instructions aren't provided.
     */
    usageInstructions?: string | React.ComponentType<{}>;
    /**
     * Extension developers are able to provide a custom item renderer for the
     *  load order page. This will get rendered instead of the default one.
     */
    customItemRenderer?: React.ComponentType<{
        className?: string;
        item: IItemRendererProps;
        forwardedRef?: (ref: any) => void;
    }>;
    /**
     * By default the FBLO extension will attempt to automatically generate the data
     *  required when publishing/exporting a collection; the noCollectionGeneration
     *  property allows game extensions to opt out of this functionality, which is useful
     *  if/when the default generation logic is insufficient for a particular game.
     */
    noCollectionGeneration?: boolean;
    /**
     * The load order page will call this functor whenever it is necessary
     *  to write a change to disk. It is up to the game extension developer to decide
     *  where/how to store this information,. Obviously - the data should be
     *  formatted in a way where it is easily deserializeable by the
     *  deserializeLoadOrder functor)
     *
     *  This functor will always be called AFTER the validate functor had
     *   a chance to ensure that any changes made to the LO are not invalid.
     *   (will not be called at all if change is not valid)
     *
     *  Expect the functor to be called whenever a load order change is
     *   applied (drag-drop, props update, etc.)
     *
     *  @param loadOrder An array consisting of load order objects which we want stored on disk.
     *    Please note that the load order array sent to the game extension's
     *    serialize functor will be sorted in the expected load order
     *
     *  @param prev the load order array state before serialization.
     */
    serializeLoadOrder: (loadOrder: LoadOrder, prev: LoadOrder) => Promise<void>;
    /**
     * Game extension should parse the Load Order file stored on disk using the
     *  same format used when serializing it in serializeLoadOrder and provide
     *  a populated load order array in the correct order.
     *
     * Please note that the validate functor will be called to verify the deserialized
     *  load order object immediately after the deserialization functor completes its
     *  operation to ensure that any newly inserted element (through manual intervention or
     *  through the game's interface) is valid.
     *
     * If for any reason the change is _not_ valid or the deserialization operation had failed,
     *  the load order will be reverted and locked until the the error is handled by
     *  the user. An error notification _will_ be raised notifying the user of any errors.
     *
     * Deserialization will be called:
     *  - As soon as the Load Order page is mounted/loaded.
     *
     *  - After the user exits a configured tool or the game to regenerate the LO
     *    in case the user had changed it while using said tool/game
     *
     *  - If the user changes profiles.
     *
     *  - On deploy/purge to ensure the user hadn't modified the mod list manually
     *    or through an external tool.
     *  @returns An object containing a deserialized array of LO entries.
     */
    deserializeLoadOrder: () => Promise<LoadOrder>;
    /**
     * Called to validate a load order object - it is the game extension's
     *  responsibility to ensure that the object is formatted correctly and that
     *  it does not breach any set rules (e.g. a locked entry had been moved to an invalid
     *  position)
     *
     * Functor is called:
     *
     * - Before serialization occurs to ensure we don't serialize and write invalid LO
     *
     * - After deserialization to ensure any invalid user tampering or changes made through the
     *   game UI is validated and removed if necessary.
     *
     * @param prev the load order array state before the serialization/deserialization
     *             functionality has been executed.
     *
     * @param current the load order array state we either want to serialize, or have
     *                deserialized and want to ensure its valid.
     *
     * @returns a validation result specifying any invalid entries - these will be displayed
     *          to the user in the load order page (accompanied by an error notification)
     *          validation passes if the validate function call returns undefined, signifying
     *          that no invalid entries have been found.
     *
     */
    validate: (prev: LoadOrder, current: LoadOrder) => Promise<IValidationResult>;
    /**
     * Predicate to allow the game extension to decide wheter the load order page should be visible
     *  (In case the game extension wants to hide or switch between different LO management logic)
     * @returns true if the load order page should be visible, false otherwise.
     */
    condition?: () => boolean;
}

declare interface ILoadOrderEntry_2<T = any> {
    id: string;
    enabled: boolean;
    name: string;
    locked?: LockedState;
    modId?: string;
    data?: T;
}

declare interface IValidationResult {
    invalid: IInvalidResult[];
}

declare interface IInvalidResult {
    id: string;
    reason: string;
}

declare type DirectoryCleaningMode = "tag" | "all";

// ---- IExtensionContext (full) ----
declare interface IExtensionContext {
    /**
     * register a settings page
     *
     * @type {IRegisterSettings}
     * @memberOf IExtensionContext
     */
    registerSettings: RegisterSettings;
    /**
     * register a mod deployment method
     *
     * @memberof IExtensionContext
     */
    registerDeploymentMethod: (method: IDeploymentMethod) => void;
    /**
     * register an installer
     * @param {string} id id for the installer. currently only used for logging
     * @param {number} priority the priority of the installer. The supported installer with the
     *                          highest priority (smallest number) gets to handle the mod.
     *                          Note: scripted fomods are handled at prio 20 and there is a fallback
     *                          installer that will handle practically any archive at prio 100 so
     *                          you want to place your installer in the range 21-99.
     *                          If your installer has priority > 100 it will probably never be
     *                          considered, if it has priority < 20 it will disable fomod installers
     *                          which only makes sense if you implement a scripted installer system
     *                          as well that is superior to fomod.
     * @param {TestSupported} testSupported function called to determine if the handler can deal
     *                                      with a mod
     * @param {InstallFunc} install function called to actually install a mod
     */
    registerInstaller: (id: string, priority: number, testSupported: TestSupported, install: InstallFunc) => void;
    /**
     * register an action (can be a button or a menu item)
     *
     * @type {IRegisterIcon}
     * @memberOf IExtensionContext
     */
    registerAction: RegisterAction;
    /**
     * register a wrapper for an existing control. Only controls designed for extension can
     * be used.
     */
    registerControlWrapper: RegisterControlWrapper;
    /**
     * registers a page for the main content area
     *
     * @type {IRegisterMainPage}
     * @memberOf IExtensionContext
     */
    registerMainPage: RegisterMainPage;
    /**
     * register a dashlet to be displayed on the welcome screen
     */
    registerDashlet: RegisterDashlet;
    /**
     * register a dialog (or any control that is rendered independent of the main content area
     * really)
     * This dialog has to control its own visibility
     */
    registerDialog: RegisterDialog;
    /**
     * registers a component to be rendered very high in the DOM, overlaying the main window.
     * Similar to registerDialogs, except that Vortex won't control whether the overlay gets rendered.
     */
    registerOverlay: RegisterOverlay;
    /**
     * registers a element to be displayed in the footer
     *
     * @type {IRegisterFooter}
     * @memberOf IExtensionContext
     */
    registerFooter: RegisterFooter;
    /**
     * register an todo message that will be shown to new users until they
     * dismiss it. You can provide a condition under which it will appear.
     * Please don't overuse this as to not intimidate the user. Also keep in mind that the
     * user can dismiss any todo message without taking action and it will never appear
     * again.
     */
    registerToDo: RegisterToDo;
    /**
     * registers a banner, which is a control that will show in a fixed location with fixed
     * size (determined by the group). If there are multiple banners in the same spot,
     * they will cycle.
     */
    registerBanner: RegisterBanner;
    /**
     * register a source (usually a website) that the mod was retrieved from and that will
     * be used as the reference for features like checking for updates and such.
     * Please note that registering this source has no other effect than adding an option
     * to the selection of mod sources, the corresponding extension has to implement
     * actual features
     * The source can also be used to browse for further mods
     */
    registerModSource: (id: string, name: string, onBrowse?: () => void, options?: IModSourceOptions) => void;
    /**
     * register a reducer to introduce new set-operations on the application
     * state.
     * Note: For obvious reasons this is executed before the store is set up so
     * many api operations are not possible during this call
     *
     * The first part of the path decides how and if state persisted:
     *   * window, settings, persistent are always persisted and automatically restored
     *   * session and all other will not be persisted at all. Although session is not
     *     treated different than any other path, please use this path  for all
     *     ephemeral state
     *
     * Another word on the path: You can introduce additional reducers for any "leaf" of
     *   the settings tree and you can introduce new "subnodes" in the tree at any depth.
     *   For technical reasons it is however not possible to introduce subnodes to a leaf
     *   or vice-versa.
     *   I.e. settings.interface contains all settings regarding the ui. Your extension
     *   can register a reducer with path ['settings', 'interface'] and ['settings', 'whatever']
     *   but not ['settings'] and not ['settings', 'interface', 'somethingelse']
     *
     * And one more thing about the spec: All things you store inside the store need to be
     *   serializable. This means: strings, numbers, booleans, arrays, objects are fine but
     *   functions are not. If you absolutely need to store a callback or something then create
     *   a "registry" or factory and store just an id that allows you to retrieve or generate
     *   the function on demand.
     *
     * @param {string[]} path The path within the settings store
     * @param {IReducerSpec} spec a IReducerSpec object that contains reducer functions and defaults
     *        for the newly introduced settings
     *
     * @memberOf IExtensionContext
     * @note If you have registerReducer calls you should call them first thing in the init function.
     *       Usually if your init call fails your extension shouldn't load at all but in case that
     *       doesn't work, registering any functionality that depends on state that never got loaded
     *       would load to further bug reports that are a lot harder to investigate
     */
    registerReducer: (path: string[], spec: IReducerSpec) => void;
    /**
     * register a hive in the store to be persisted. A hive is a top-level branch in the state,
     * like "settings", "state", ...
     * You must not register a hive that is already being persisted or you get data inconsistency.
     * Do not use this on a hive that is registered with "registerPersistor". With this function,
     * Vortex takes care of storing/restoring the data, with registerPersistor you can customize the
     * file format.
     *
     * @param {PersistingType} type controls where the state is stored and when it is loaded
     * @param {string} hive the top-level key inside the state.
     *
     * @memberOf IExtensionContext
     */
    registerSettingsHive: (type: PersistingType, hive: string) => void;
    /**
     * registers a handler for a download URL scheme (e.g. "nxm"). The handler
     * resolves the scheme-specific URL to a plain http/https URL that can be
     * downloaded directly.
     */
    registerDownloadProtocol: (scheme: string, handler: (inputUrl: string) => PromiseLike<{
        urls: string[];
        updatedUrl?: string;
        meta: unknown;
    }>) => void;
    /**
     * register a new persistor that will hook a data file into the application store,
     * meaning any part of the application can access that data like any other data in the application
     * state and the UI will automatically refresh if it's tied to that data.
     * This way you can unify the access to foreign data files
     *
     * @param {string} hive the top-level key inside the state that this persistor will add
     *                      it's data to. We can't add persistors inside an existing node (
     *                      technical reasons) but you can implement an aggregator-persistor
     *                      that syncs sub-nodes with different files
     * @param {IPersistor} persistor the persistor. Adhere to the interface and it should be fine
     * @param {number} debounce this value (in milliseconds) determins how frequent the file will
     *                          be updated on disk. Higher values reduce load and disk activity
     *                          but more data could be lost in case of an application crash.
     *                          Defaults to 200 ms
     *
     * @memberOf IExtensionContext
     */
    registerPersistor: (hive: string, persistor: IPersistor, debounce?: number) => void;
    /**
     * add an attribute to a table. An attribute can appear as a column inside the table or as a
     * detail field in the side panel.
     * The tableId identifies, obviously, the table to which the attribute should be added. Please
     * find the right id in the documentation of the corresponding extension.
     * Please prefer specifying the attribute as a function returning the ITableAttribute instead of
     * the attribute directly
     */
    registerTableAttribute: (tableId: string, attribute: ITableAttribute) => void;
    /**
     * add a check that will automatically be run on the specified event.
     * Such checks can be used by extensions to check the integrity of their own data, of the
     * application setup or that of the game and present them to the user in a common way.
     *
     * @memberOf IExtensionContext
     */
    registerTest: (id: string, event: string, check: CheckFunction) => void;
    /**
     * register a health check. Pass an IHealthCheck for whole-game checks, or
     * an IModHealthCheck for per-mod checks (the registry iterates mods and
     * aggregates per-mod results).
     *
     * Prefer this over the legacy `registerTest` for new code.
     *
     * @memberOf IExtensionContext
     */
    registerHealthCheck: (healthCheck: IHealthCheck | IModHealthCheck) => void;
    /**
     * register a handler for archive types so the content of such archives is exposed to
     * the application (especially other extensions)
     *
     * @memberOf IExtensionContext
     */
    registerArchiveType: (extension: string, handler: ArchiveHandlerCreator) => void;
    /**
     * registers support for a game
     *
     * @param {IGame} game
     */
    registerGame: (game: IGame) => void;
    /**
     * register a game stub. This is to ease the transition for games that used to be bundled with
     * Vortex and might already be in use but are now maintained by a third party.
     */
    registerGameStub: (game: IGame, ext: IExtensionDownloadInfo) => void;
    /**
     * registers support for a game store.
     *
     * @param {IGameStore} gameStore
     */
    registerGameStore: (gameStore: IGameStore) => void;
    /**
     * registers a provider for general information about a game
     * @param {string} id unique id identifying the provider
     * @param {number} priority if two providers provide the same info (same key) the one with the
     *                          higher priority (smaller number) ends up providing that piece of info
     * @param {number} expireMS the time (in milliseconds) before the info "expires". After expiry it
     *                          will be re-requested. You usually want this to be several days, not
     *                          seconds or milliseconds
     * @param {string[]} keys the keys this provider will provide. If the query function doesn't
     *                        return a value for one of these keys, a null is stored. If the query
     *                        returns keys that aren't listed here they will still be stored, but
     *                        the query will only be run if a listed key is missing or the expiry time
     *                        runs out
     * @param {Function} query the query function
     */
    registerGameInfoProvider: (id: string, priority: number, expireMS: number, keys: string[], query: GameInfoQuery) => void;
    /**
     * register an extractor that can access all information known about a downloaded archive and
     * tranfer them into the modInfo data structure so it can be accessed when rendering/managing
     * the mod
     *
     * @param {number} priority determins the order in which the attributes are combined.
     *                          if two extractors produce the same attribute, the one with the higher
     *                          priority (smaller number) wins. The default attributes retrieved from
     *                          the meta database have priority 100.
     * @param {AttributeExtractor} extractor the function producing mod attributes
     */
    registerAttributeExtractor: (priority: number, extractor: AttributeExtractor) => void;
    /**
     * register a mod type
     * @param {string} id internal identifier for this mod type. can't be the empty string ''!
     * @param {number} priority if there is difficulty differentiating between two mod types, the
     *                          higher priority (smaller number) one wins.
     *                          Otherwise please use 100 so there is room for other extensions
     *                          with lower and higher priority
     * @param {(gameId) => boolean} isSupported return true if the mod type is supported for this
     *                                          game
     * @param {(game: IGame) => string} getPath given the specified game, return the absolute path to
     *                                          where games of this type should be installed.
     * @param {(instructions) => PromiseBB<boolean>} test given the list of install instructions,
     *                                                  determine if the installed mod is of this type
     * @param {IModTypeOptions} options options controlling the mod type
     */
    registerModType: (id: string, priority: number, isSupported: (gameId: string) => boolean, getPath: (game: IGame) => string, test: (installInstructions: IInstruction[]) => Promise_2<boolean>, options?: IModTypeOptions) => void;
    /**
     * register an action sanity check
     * a sanity check like this is called before any redux-action of the specified type and gets
     * an opportunity to reject it with an error message.
     * This is more powerful than checking inside the reducer as you can access the entire state
     * for the check and it's more robust than checking before dispatching the action, because actions
     * may be dispatched from many places.
     * Please don't overdo this for high-frequency actions as that may affect performance. Also
     * be aware of side effects from stopping an action as all other code is still run.
     * I.e. if you'd reject the addition of a downloaded file, the file itself is still there.
     * In extreme cases you could instead throw an exception from the check (which would bubble up
     * through the dispatch call) which will likely crash Vortex.
     * That might be preferrable to corrupting state
     * Further: Most actions are processed twice, once in the UI process where they got triggered and
     *   in the main process where they get persisted to disk. If you stop an action in the UI
     *   process it will not get forwarded to the main process, so this check only runs once. If you
     *   allow it through though, this check is done a second time in the main process and you *need*
     *   to generate the same result, you can't allow an action in the UI process and then reject it
     *   in the main process!
     *   Due to checks being run twice, if you write a log message that also will happen twice. You
     *   can check "process.type === 'browser') to log only in the main (aka browser) process but
     *   again: The result of the check *has to has to has to* be the same between all processes.
     * @param {string} actionType type of the action (like STORE_WINDOW_SIZE)
     * @param {SanityCheck} check the check to run for the specified action
     */
    registerActionCheck: (actionType: string, check: SanityCheck) => void;
    /**
     * register a file merge that needs to happen during deployment.
     * modType is the mod type this applies to, so only mods from this mod type are merged
     * and the output merge is of that type as well.
     *
     * This api is - complex - as it tries to cover multiple related use cases. Please
     * make sure you understand how it works becauses trial&error might drive you mad.
     *
     * The way this works is that as part of deployment the "in" files get copied to a working
     * directory. It's ok for these files to be non-existent. It's ok for these files to be from one
     * of the deployed mods (see below) or a file generated by or shipped with the game itself.
     * Then the "merge" function is called on each matching file from each mod so you get an
     * opportunity to incorporate the modded content into the file in the working directory
     * Finally, the merged file from the working directory is deployed, just like every other file,
     * based on which mod type you specified.
     * If the "in" file was from mone of the mods, the merge function will be called with that
     * file again, so it's your own responsibility to not duplicate the content from that file.
     * If the "in" file did not exist, you get an empty file as the basis to merge into, that is not
     * an error.
     * The "out" path specified by the baseFiles is the relative path of the "temporary" file
     * in the working directory. Together with the mod type, this will control what the final output
     * path is.
     */
    registerMerge: (test: MergeTest, merge: MergeFunc, modType: string) => void;
    /**
     * register an interpreter to be used to run files of the specified type when starting with
     * IExtensionApi.runExecutable
     * @param {string} extension File extension to handle
     * @param {string} apply A filter function that will receive the run parameters as provided by
     *                       the user (with the script as the executable) and should return adjusted
     *                       parameters that will actually invoke the right interpreter.
     *                       If the interpreter is not installed/found, please throw a
     *                       "MissingInterpreter" exception so Vortex can show a nicer error message
     */
    registerInterpreter: (extension: string, apply: (call: IRunParameters) => IRunParameters) => void;
    /**
     * register a hook to be called before Vortex starts any tool and is allowed to replace parameter
     * or cancel the start by rejecting with ProcessCanceled or UserCanceled.
     * This could be used as a more powerful replacement for registerInterpreter.
     * Interpreters registered with registerInterpreter will be processed before any hooks are applied
     * @param {number} priority Hooks are applied in ascending priority order. Please choose
     *                          priorities with a bit of space between hooks you know about so that
     *                          other extension developers can insert their own hooks between.
     *                          Non-extension hooks will be applied in steps of 100
     * @param {string} id identifier for the hook. This will only be used for logging
     * @param {function} hook the hook to be called
     */
    registerStartHook: (priority: number, id: string, hook: (call: IRunParameters) => PromiseLike<IRunParameters>) => void;
    /**
     * register a migration step. This migration is always called when the loaded extension has
     * a different version from the one that was used last.
     * This way when the new version requires any form of migration (upgrading state for example)
     * it can be done from there. The version that was previously run is being passed to the migration
     * function so the extension can determine if the upgrade is actually necessary and if so, which
     * (if there are multiple).
     * IMPORTANT: Use the old version only to save time, your migration must not cause break anything
     *   if this version is inaccurate. E.g. if state was manipulated/damaged, Vortex may send 0.0.0
     *   for the old version even when the current version was run before.
     * If the extension was never loaded before, the version "0.0.0" is passed in.
     * Please note: Vortex will continue running, with the extension loaded, after migrate is called,
     *   it is not currently possible to delay loading an extension until the migration is complete.
     *   This means one of these must be true:
     *     - the extension is functional without the migration, at least so much so that it doesn't
     *       cause "damage"
     *     - the extension disables/blocks itself until the migration is done
     *     - the migration is synchronous so that the migrate function doesn't return until it's done.
     * Important: Migration happens in the *main process*, not in the renderer process.
     * @param {function} migrate called if the running extension version differs from the old one.
     *                           As soon as the promise returned from this is resolved, the stored
     *                           version number is updated.
     */
    registerMigration: (migrate: (oldVersion: string) => Promise_2<void>) => void;
    /**
     * register a file to be stored with the profile. It will always be synchronised with the current
     * profile, so when users switch to a different profile, this file will be copied to the
     * profile they're switching away from, then the corresponding file from the profile they're
     * switching to is copied to filePath.
     * filePath can either be a static string or a function returning a promise that resolves
     * to the actual file path. The latter allows for the path to be determined dynamically
     */
    registerProfileFile?: (gameId: string, filePath: string | (() => PromiseLike<string[]>)) => void;
    /**
     * register a profile feature that can be toggled/configured on the profiles screen.
     * The configured value can be queried at
     * state.persistent.profiles.<profile id>.features.<feature id>
     */
    registerProfileFeature?: (featureId: string, type: string, icon: string, label: string, description: string, supported: () => boolean) => void;
    /**
     * register a game version resolution provider.
     */
    registerGameVersionProvider?: (id: string, priority: number, supported: GameVersionProviderTest, getVersion: GameVersionProviderFunc, options?: IGameVersionProviderOptions) => void;
    /**
     * register a handler that can be used to preview or diff files.
     * A handler can return a promise rejected with a "ProcessCanceled" exception to indicate
     * it doesn't support the file type, in which case the next handler is tried.
     * If no handler supports a file type, an error is displayed.
     *
     * Now at the lowest level a preview handler just has to be able to show a single file
     * of the file type, in which case it should show the first file from the list passed in
     * as a parameter, or offer the user a choice. More advanced handlers may show a diff between
     * the files.
     * If the "allowPick" option is specified the caller would like the user to be
     * able to pick one of the files and that choice should then be returned but
     * this is an optional feature the handler doesn't need to support.
     *
     * Handlers that support both diffing files and picking choices should have high
     * priority (0-100), handlers that support diffing but not picking should be
     * put into the range (100-200), handlers that only support showing a single
     * file should be in the range (300-infinite).
     * (Obviously the use case where the handler supports picking files but can only
     * show a single file doesn't exist because duh.)
     * This way the most feature rich handler supporting a file type will get picked.
     *
     * Note: If the viewer supports picking the Promise shall resolve after the
     *   choice is made and include the selected entry, if it doesn't it can resolve
     *   as soon as the handler knows whether it supports the file.
     */
    registerPreview?: (priority: number, handler: (files: IPreviewFile[], allowPick: boolean) => Promise_2<IPreviewFile>) => void;
    /**
     * register a callback that will introduce additional variables that can be used as part of
     * tool command lines. The callback you provide here gets called every time a tool gets started
     * from vortex, the returned object gets merged with all other parameter object and then used
     * when resolving the final command line.
     * Please use keys that are all upper case and consist only of latin characters and underscores.
     * While this is not necessary from a technical standpoint it's more consistent and predictable
     * for users.
     * Also make sure the keys you return are sufficiently unique to avoid collisions
     * @param callback the function that gets called to generate variables. the argument
     *                 passed to this contains details about the tool being started, usually
     *                 you will probably not need this
     */
    registerToolVariables: (callback: ToolParameterCB) => void;
    registerLoadOrderPage: (gameEntry: IGameLoadOrderEntry) => void;
    /**
     * Add file based load ordering functionality to the specified game.
     *  Please use this instead of registerLoadOrderPage
     */
    registerLoadOrder: (gameInfo: ILoadOrderGameInfo) => void;
    /**
     * Sets up a stack for a history of events that can be presented to the user
     */
    registerHistoryStack: (id: string, options: IHistoryStack) => void;
    /**
     * Allows extensions to define additional data to add to a collection
     */
    registerGameSpecificCollectionsData: (data: ICollectionsGameSupportEntry) => void;
    /**
     * add a function to the IExtensionApi object that is made available to all other extensions
     * in the api.ext object.
     */
    registerAPI: (name: string, func: (...args: any[]) => any, options: IApiFuncOptions) => void;
    /**
     * specify that a certain range of versions of vortex is required
     * (see https://www.npmjs.com/package/semver for syntax documentation).
     * If you call this multiple times, all ranges have to match so that makes little sense
     */
    requireVersion: (versionRange: string) => void;
    /**
     * register a dependency on a different extension
     * @param {string} extId id of the extension that this one depends on
     * @param {string} version a semver version range that the mod is compatible with
     * @param {boolean} optional if set to true, the extension will not fail if the dependency is not found
     */
    requireExtension: (extId: string, version?: string, optional?: boolean) => void;
    /**
     * called once after the store has been set up and after all extensions have been initialized
     * This means that if your extension registers its own extension function
     * (@see registerExtensionFunction) then those registrations happen before once is called.
     *
     * You shouldn't make assumptions on the order in which extensions are loaded and on them to be
     * loaded synchronously, so if you have initialization code that requires another extension to
     * be initialized first, you should check if that happened already in your "once" call and react
     * to some sort of event that would indicate that other initialization to be finished (usually
     * a state change)
     *
     * @memberOf IExtensionContext
     */
    once: (callback: () => void | PromiseLike<void>) => void;
    /**
     * similar to once but this callback will be run (only) on the electron "main" process.
     * Use this only if you absolutely must (if you don't know what electron main process means, it's
     * almost certain you don't want this).
     * While almost all program logic of Vortex runs in the renderer process, some libraries will not
     * work correctly on that process so you have to run on the main process.
     *
     * @deprecated This is a very niche use case and modern Electron practices are explicitly
     * discouraging running code on the main process. This will be removed in future versions.
     *
     * If you need unrestricted NodeJS environment for your extension - use a separate NodeJS process
     * and communicate with it via IPC.
     *
     * If you need to run code before the renderer process is ready,
     * inform the Vortex team about your use case and we will investigate your requirements or
     * suggest alternatives.
     */
    onceMain: (callback: () => void) => void;
    /**
     * contains various utility functions. It's valid to store this object inside
     * the extension for later use.
     *
     * @type {IExtensionApi}
     * @memberOf IExtensionContext
     */
    api: IExtensionApi;
    /**
     * proxy to make optional register calls (if such calls are invalid in the api the extension
     * will not be unloaded)
     */
    optional: any;
}

