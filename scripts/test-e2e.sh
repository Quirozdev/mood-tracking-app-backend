#!/usr/bin/env bash

set -euo pipefail

cleanup() {
    npm run test:infra:down
}

trap cleanup EXIT

npm run test:infra:up
npm run migration:run:test

NODE_ENV=test npx jest --config ./test/jest-e2e.json --runInBand