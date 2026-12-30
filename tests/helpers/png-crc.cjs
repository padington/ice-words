'use strict';
// zlib.crc32 is not available on Node 22.0–22.1 (also supported).
module.exports = require('node:zlib').crc32 ?? function crc32(data) {
  let crc = -1;
  for (const byte of data) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return ~crc >>> 0;
};
