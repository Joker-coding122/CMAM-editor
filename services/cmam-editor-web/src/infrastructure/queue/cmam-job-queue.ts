export interface CmamJobQueue {
  enqueue(name: string, payload: Record<string, unknown>): Promise<void>;
}

export class NoopCmamJobQueue implements CmamJobQueue {
  async enqueue(): Promise<void> {}
}
