import type { AppManifest, EngineDebugHooks, I18nManager } from '../../engine';

/**
 * Shared runtime session contract returned by every demo entrypoint mounted
 * inside the HTML5 Demo Launcher.
 */
export interface DemoSession<
  TLocale extends string = any,
  TKey extends string = any,
> {
  readonly id: string;
  readonly name: string;
  readonly manifest: AppManifest;
  readonly hooks: EngineDebugHooks;
  readonly i18n: I18nManager<TLocale, TKey>;
  dispose(): void;
}
