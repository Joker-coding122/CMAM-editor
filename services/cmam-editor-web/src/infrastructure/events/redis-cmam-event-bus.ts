import type { CmamHookBus, CmamHookHandler, CmamHookPayload, CmamWorkspaceHookName } from "./cmam-event-bus";

export class RedisCmamEventBus implements CmamHookBus {
  on(_name: CmamWorkspaceHookName, _handler: CmamHookHandler): void {
    throw new Error("CMAM_NOT_IMPLEMENTED_REDIS_EVENT_BUS");
  }

  async emit(_name: CmamWorkspaceHookName, _payload: CmamHookPayload): Promise<void> {
    throw new Error("CMAM_NOT_IMPLEMENTED_REDIS_EVENT_BUS");
  }
}
