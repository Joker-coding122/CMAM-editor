# cmam-compile

Ownership: core.

This service owns document compilation orchestration. Business code must depend on the `CompileBackend` interface from `cmam-plugin-api`; it must not spawn compiler processes directly.

Prompt 0 only creates the empty package skeleton. The local process backend is planned for P0 implementation, while Docker sandboxing remains P1.
