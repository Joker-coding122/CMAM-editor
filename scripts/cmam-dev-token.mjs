#!/usr/bin/env node
import { buildCmamDevToken } from "../packages/cmam-embed-protocol/dist/token.js";

const userId = process.argv[2] ?? "u1";
const teamId = process.argv[3] ?? "t1";
const displayName = process.argv[4] ?? "Dev";

console.log(buildCmamDevToken(userId, teamId, displayName));
