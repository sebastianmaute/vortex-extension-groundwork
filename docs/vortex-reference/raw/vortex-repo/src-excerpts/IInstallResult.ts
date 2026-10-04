// Source: https://github.com/Nexus-Mods/Vortex/blob/826298d/src/renderer/src/extensions/mod_management/types/IInstallResult.ts (commit 826298d, 2026-10-03; fetched 2026-10-04) | verbatim, full file
import type { IRule } from "./IMod";

export type InstructionType =
  | "copy"
  | "mkdir"
  | "submodule"
  | "generatefile"
  | "iniedit"
  | "unsupported"
  | "attribute"
  | "setmodtype"
  | "error"
  | "rule";

export interface IInstruction {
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

export interface IInstallResult {
  instructions: IInstruction[];
}
