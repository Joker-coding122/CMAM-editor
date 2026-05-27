export class CmamHealthController {
  getHealth() {
    return {
      service: "cmam-editor-web",
      status: "ok",
    } as const;
  }
}
