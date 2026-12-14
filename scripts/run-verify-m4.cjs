const Module = require('node:module');
const path = require('node:path');

const distSrcRoot = path.resolve(__dirname, '../.verify-dist/src');
const originalResolveFilename = Module._resolveFilename;

Module._resolveFilename = function (request, parent, isMain, options) {
  if (request.startsWith('@/')) {
    const mapped = path.join(distSrcRoot, request.slice(2));
    return originalResolveFilename.call(this, mapped, parent, isMain, options);
  }
  return originalResolveFilename.call(this, request, parent, isMain, options);
};

require('../.verify-dist/scripts/verify-milestone4.js');
