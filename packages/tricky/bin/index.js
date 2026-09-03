#!/usr/bin/env node

const commands = ['dev', 'preview', 'list', 'deploy', 'backfill', 'profile'];
const command = process.argv[2];

if (!commands.includes(command)) {
  console.error(`Command not found: ${command}`);
  process.exit(1);
}

await import(`./${command}.js`);
