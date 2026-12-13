#!/usr/bin/env bash

set -euo pipefail

cleanup() {
    npm run test:infra:down
}

trap cleanup EXIT

npm run test:infra:up
npm run test:storage:setup
npm run migration:run:test

NODE_OPTIONS="${NODE_OPTIONS:+$NODE_OPTIONS }--experimental-vm-modules" \
  npx jest --config ./test/jest-e2e.json --runInBand