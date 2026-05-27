import type {
  CmamHookBus,
  CmamHookHandler,
  CmamHookPayload,
  CmamWorkspaceHookName,
} from "@cmam-editor/cmam-plugin-api";

export type { CmamHookBus, CmamHookHandler, CmamHookPayload, CmamWorkspaceHookName };

export class InMemoryCmamHookBus implements CmamHookBus {
  private readonly handlers = new Map<CmamWorkspaceHookName, CmamHookHandler[]>();

  on(name: CmamWorkspaceHookName, handler: CmamHookHandler): void {
    const handlers = this.handlers.get(name) ?? [];
    handlers.push(handler);
    this.handlers.set(name, handlers);
  }

  async emit(name: CmamWorkspaceHookName, payload: CmamHookPayload): Promise<void> {
    for (const handler of this.handlers.get(name) ?? []) {
      await handler(payload);
    }
  }
}
