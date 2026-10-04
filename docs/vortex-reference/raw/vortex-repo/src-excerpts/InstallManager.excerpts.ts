// Source: https://github.com/Nexus-Mods/Vortex/blob/826298d/src/renderer/src/extensions/mod_management/InstallManager.ts#L1031-L1052 (commit 826298d, 2026-10-03; fetched 2026-10-04) | verbatim excerpt, lines 1031-1052
  /**
   * add an installer extension
   *
   * @param {number} priority priority of the installer. the lower the number the higher
   *                          the priority, so at priority 0 the extension would always be
   *                          the first to be queried
   * @param {TestSupported} testSupported
   * @param {IInstall} install
   *
   * @memberOf InstallManager
   */
  public addInstaller(
    id: string,
    priority: number,
    testSupported: TestSupported,
    install: InstallFunc,
  ) {
    this.mInstallers.push({ id, priority, testSupported, install });
    this.mInstallers.sort((lhs: IModInstaller, rhs: IModInstaller): number => {
      return lhs.priority - rhs.priority;
    });
  }

// Source: https://github.com/Nexus-Mods/Vortex/blob/826298d/src/renderer/src/extensions/mod_management/InstallManager.ts#L4150-L4182 (commit 826298d, 2026-10-03; fetched 2026-10-04) | verbatim excerpt, lines 4150-4182
  private async determineModType(
    gameId: string,
    installInstructions: IInstruction[],
  ): Promise<string> {
    log("info", "determine mod type", { gameId });
    const game = getGame(gameId);
    if (game === undefined) {
      return Promise.reject(new Error(`Invalid game "${gameId}"`));
    }
    const modTypes: IModType[] = game.modTypes;
    const sorted = modTypes.sort((lhs, rhs) => lhs.priority - rhs.priority);
    let found = false;

    // sequential: order matters, first match wins
    for (const type of sorted) {
      if (found) {
        continue;
      }
      try {
        const matches = await Promise.resolve(type.test(installInstructions));
        if (matches) {
          found = true;
          return type.typeId;
        }
      } catch (err) {
        log("error", "invalid mod type", {
          typeId: type.typeId,
          error: getErrorMessageOrDefault(err),
        });
      }
    }
    return "";
  }

// Source: https://github.com/Nexus-Mods/Vortex/blob/826298d/src/renderer/src/extensions/mod_management/InstallManager.ts#L4270-L4300 (commit 826298d, 2026-10-03; fetched 2026-10-04) | verbatim excerpt, lines 4270-4300
  private validateInstructions(instructions: IInstruction[]): IInvalidInstruction[] {
    const sanitizeSep = new RegExp("/", "g");
    // Validate the ungrouped instructions and return errors (if any)
    const invalidDestinationErrors: IInvalidInstruction[] = instructions
      .filter((instr) => {
        if (instr.destination) {
          // This is a temporary hack to avoid invalidating fomod instructions
          //  which will include a path separator at the beginning of a relative path
          //  when matching nested stop patterns.
          const destination =
            instr.destination.charAt(0) === path.sep
              ? instr.destination.substr(1)
              : instr.destination;

          // Ensure we use windows path separators as scripted installers
          //  will sometime return *nix separators.
          const sanitized =
            process.platform === "win32" ? destination.replace(sanitizeSep, path.sep) : destination;
          return !isPathValid(sanitized, true);
        }

        return false;
      })
      .map((instr) => {
        return {
          type: instr.type,
          error: `invalid destination path: "${instr.destination}"`,
        };
      });

    return [].concat(invalidDestinationErrors);

// Source: https://github.com/Nexus-Mods/Vortex/blob/826298d/src/renderer/src/extensions/mod_management/InstallManager.ts#L4360-L4377 (commit 826298d, 2026-10-03; fetched 2026-10-04) | verbatim excerpt, lines 4360-4377
  private async processMKDir(instructions: IInstruction[], destinationPath: string): Promise<void> {
    for (const instruction of instructions) {
      await fs.ensureDirAsync(path.join(destinationPath, instruction.destination));
    }
  }

  private async processGenerateFiles(
    generatefile: IInstruction[],
    destinationPath: string,
  ): Promise<void> {
    for (const gen of generatefile) {
      const outputPath = path.join(destinationPath, gen.destination);
      await fs.ensureDirAsync(path.dirname(outputPath));
      // data buffers are sent to us base64 encoded
      await fs.writeFileAsync(outputPath, gen.data);
    }
  }


// Source: https://github.com/Nexus-Mods/Vortex/blob/826298d/src/renderer/src/extensions/mod_management/InstallManager.ts#L4442-L4558 (commit 826298d, 2026-10-03; fetched 2026-10-04) | verbatim excerpt, lines 4442-4558
  private processAttribute(
    api: IExtensionApi,
    attribute: IInstruction[],
    gameId: string,
    modId: string,
  ): Promise<void> {
    attribute.forEach((attr) => {
      api.store.dispatch(setModAttribute(gameId, modId, attr.key, attr.value));
    });
    return Promise.resolve();
  }

  private processEnableAllPlugins(
    api: IExtensionApi,
    enableAll: IInstruction[],
    gameId: string,
    modId: string,
  ): Promise<void> {
    if (enableAll.length > 0) {
      api.store.dispatch(setModAttribute(gameId, modId, "enableallplugins", true));
    }
    return Promise.resolve();
  }

  private processSetModType(
    api: IExtensionApi,
    installContext: InstallContext,
    types: IInstruction[],
    gameId: string,
    modId: string,
  ): Promise<void> {
    if (types.length > 0) {
      const type = types[types.length - 1].value;
      installContext.setModType(modId, type);
      api.store.dispatch(setModType(gameId, modId, type));
      if (types.length > 1) {
        log("error", "got more than one mod type, only the last was used", {
          types,
        });
      }
    }
    return Promise.resolve();
  }

  private processRule(
    api: IExtensionApi,
    rules: IInstruction[],
    gameId: string,
    modId: string,
  ): void {
    const batched = rules.reduce((acc, rule) => {
      acc.push(addModRule(gameId, modId, rule.rule));
      return acc;
    }, []);
    batchDispatch(api.store, batched);
  }

  private processIniEdits(
    api: IExtensionApi,
    iniEdits: IInstruction[],
    destinationPath: string,
    gameId: string,
    modId: string,
  ): Promise<void> {
    if (iniEdits.length === 0) {
      return Promise.resolve();
    }

    const byDest: { [dest: string]: IInstruction[] } = iniEdits.reduce(
      (prev: { [dest: string]: IInstruction[] }, value) => {
        setdefault(prev, value.destination, []).push(value);
        return prev;
      },
      {},
    );

    return Promise.resolve(fs.ensureDirAsync(path.join(destinationPath, INI_TWEAKS_PATH)))
      .then(() =>
        Promise.all(
          Object.keys(byDest).map((destination) => {
            const bySection: { [section: string]: IInstruction[] } = byDest[destination].reduce(
              (prev: { [section: string]: IInstruction[] }, value) => {
                setdefault(prev, value.section, []).push(value);
                return prev;
              },
              {},
            );

            const renderKV = (instruction: IInstruction): string =>
              `${instruction.key} = ${instruction.value}`;

            const renderSection = (section: string) =>
              [`[${section}]`].concat(bySection[section].map(renderKV)).join(os.EOL);

            const content = Object.keys(bySection).map(renderSection).join(os.EOL);

            const basename = path.basename(destination, path.extname(destination));
            const tweakId = `From Installer [${basename}].ini`;
            api.store.dispatch(setINITweakEnabled(gameId, modId, tweakId, true));

            return fs.writeFileAsync(path.join(destinationPath, INI_TWEAKS_PATH, tweakId), content);
          }),
        ),
      )
      .then(() => undefined);
  }

  private modTypeExists = (gameId: string, modType: string): boolean => {
    if (!modType || !gameId) {
      return false;
    }
    const game = getGame(gameId);
    if (game === undefined) {
      return false;
    }
    return game.modTypes.some((type) => type.typeId === modType);
  };

// Source: https://github.com/Nexus-Mods/Vortex/blob/826298d/src/renderer/src/extensions/mod_management/InstallManager.ts#L4590-L4660 (commit 826298d, 2026-10-03; fetched 2026-10-04) | verbatim excerpt, lines 4590-4660
      //  this will just add extra complexity to an already complex process.
      result.overrideInstructions = [];
    }
    const overrideMap = new Map<string, IInstruction>();
    result.overrideInstructions?.forEach((instr) => {
      let key = instr.source ?? instr.type;
      if (key == null) {
        return;
      }
      key = key.toUpperCase();
      if (instr.type !== "setmodtype" || this.modTypeExists(gameId, instr?.value)) {
        overrideMap.set(key, instr);
      } else {
        log("warn", "mod type does not exist", instr);
      }
    });

    const finalInstructions = result.instructions
      .filter((instr) => (instr.source ?? instr.type) != null)
      .map((instr) => {
        const key = (instr.source ?? instr.type).toUpperCase();
        const overrideEntry = overrideMap.get(key);
        if (overrideEntry) {
          log("debug", "overriding instruction", {
            key,
            type: instr.type,
            override: JSON.stringify(overrideEntry),
          });
        }
        return overrideEntry ?? instr;
      });

    // Add instructions from result.overrideInstructions that are not already present in finalInstructions
    if (Array.isArray(result.overrideInstructions)) {
      const existingKeys = new Set(
        finalInstructions.map((instr) => (instr.source ?? instr.type).toUpperCase()),
      );
      for (const instr of result.overrideInstructions) {
        let key = instr.source ?? instr.type;
        if (key == null) {
          continue;
        }
        key = key.toUpperCase();
        // For copy instructions, ensure no duplicate destinations
        if (instr.type === "copy") {
          const isDuplicate = finalInstructions.some(
            (existingInstr) =>
              existingInstr.type === "copy" && existingInstr.destination === instr.destination,
          );
          if (isDuplicate) {
            // The assumption here is that the override instruction does not contain
            //  the correct source information so we use the original instruction
            continue;
          }
        }
        if (
          !existingKeys.has(key) &&
          (instr.type !== "setmodtype" || this.modTypeExists(gameId, instr?.value))
        ) {
          finalInstructions.push(instr);
        }
      }
    }

    const invalidInstructions = this.validateInstructions(finalInstructions);
    if (invalidInstructions.length > 0) {
      const game = getGame(gameId);
      // we can also get here with invalid instructions from scripted installers
      // so even if the game is not contributed, this is still probably not a bug
      // const allowReport = (game.contributed === undefined);
      const allowReport = false;

// Source: https://github.com/Nexus-Mods/Vortex/blob/826298d/src/renderer/src/extensions/mod_management/InstallManager.ts#L4720-L4763 (commit 826298d, 2026-10-03; fetched 2026-10-04) | verbatim excerpt, lines 4720-4763
    // log('debug', 'installer instructions',
    //     JSON.stringify(result.instructions.map(instr => _.omit(instr, ['data']))));
    this.reportUnsupported(api, instructionGroups.unsupported, archivePath);

    return this.processMKDir(instructionGroups.mkdir, destinationPath)
      .then(() =>
        this.extractArchive(
          api,
          archivePath,
          tempPath,
          destinationPath,
          instructionGroups.copy,
          gameId,
        ),
      )
      .then(() => this.processGenerateFiles(instructionGroups.generatefile, destinationPath))
      .then(() =>
        this.processIniEdits(api, instructionGroups.iniedit, destinationPath, gameId, modId),
      )
      .then(() =>
        this.processSubmodule(
          api,
          installContext,
          instructionGroups.submodule,
          destinationPath,
          gameId,
          modId,
          choices,
          unattended,
          details,
        ),
      )
      .then(() => this.processAttribute(api, instructionGroups.attribute, gameId, modId))
      .then(() =>
        this.processEnableAllPlugins(api, instructionGroups.enableallplugins, gameId, modId),
      )
      .then(() =>
        this.processSetModType(api, installContext, instructionGroups.setmodtype, gameId, modId),
      )
      .then(() => {
        this.processRule(api, instructionGroups.rule, gameId, modId);
        return Promise.resolve();
      });
  }

