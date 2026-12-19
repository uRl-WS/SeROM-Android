/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot. All rights reserved.
 * @license GPL-3.0-or-later
 */

export { createEmulatorEngine } from './createEngine';
export { WebEmulatorEngine as SeromEmulatorEngine } from './webEngine';
export type {
  EmulatorBackendKind,
  EmulatorEngine,
  LaunchEmulatorOptions,
  SaveStateResult,
  ScreenViewportRect,
} from './types';
