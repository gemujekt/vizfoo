// vizfoo · ZIP-Dateien für den Release, bei gleichem Inhalt bitgleich. Benutzt von mcp-paket.js
'use strict';
const zlib = require('zlib');

/* ---------------------------------------------------------------- ZIP ohne Abhängigkeiten
   Einträge in fester Reihenfolge, feste Zeit (DOS-Format, Ortszeit-unabhängig aus UTC), Deflate.
   liste: [Name, Inhalt, Rechte], Rechte ohne Angabe 0644. */
function zip(liste, epoche) {
  const d = epoche ? new Date(epoche * 1000) : new Date(Date.UTC(1980, 0, 1));
  const zeit = (d.getUTCHours() << 11) | (d.getUTCMinutes() << 5) | (d.getUTCSeconds() >> 1);
  const datum = ((Math.max(d.getUTCFullYear(), 1980) - 1980) << 9) | ((d.getUTCMonth() + 1) << 5) | d.getUTCDate();
  const teile = [], zentral = []; let pos = 0;
  for (const [name, daten, rechte] of liste) {
    const n = Buffer.from(name, 'utf8'), roh = zlib.deflateRawSync(daten, { level: 9 }), c = crc32(daten);
    const kopf = Buffer.alloc(30);
    kopf.writeUInt32LE(0x04034b50, 0); kopf.writeUInt16LE(20, 4); kopf.writeUInt16LE(0x0800, 6); kopf.writeUInt16LE(8, 8);
    kopf.writeUInt16LE(zeit, 10); kopf.writeUInt16LE(datum, 12); kopf.writeUInt32LE(c, 14); kopf.writeUInt32LE(roh.length, 18); kopf.writeUInt32LE(daten.length, 22);
    kopf.writeUInt16LE(n.length, 26); kopf.writeUInt16LE(0, 28);
    const z = Buffer.alloc(46);
    z.writeUInt32LE(0x02014b50, 0); z.writeUInt16LE(0x0314, 4); z.writeUInt16LE(20, 6); z.writeUInt16LE(0x0800, 8); z.writeUInt16LE(8, 10);
    z.writeUInt16LE(zeit, 12); z.writeUInt16LE(datum, 14); z.writeUInt32LE(c, 16); z.writeUInt32LE(roh.length, 20); z.writeUInt32LE(daten.length, 24);
    z.writeUInt16LE(n.length, 28); z.writeUInt16LE(0, 30); z.writeUInt16LE(0, 32); z.writeUInt16LE(0, 34); z.writeUInt16LE(0, 36);
    z.writeUInt32LE(((0o100000 | (rechte || 0o644)) << 16) >>> 0, 38); z.writeUInt32LE(pos, 42);
    teile.push(kopf, n, roh); zentral.push(z, n); pos += kopf.length + n.length + roh.length;
  }
  const zl = zentral.reduce((s, b) => s + b.length, 0), ende = Buffer.alloc(22);
  ende.writeUInt32LE(0x06054b50, 0); ende.writeUInt16LE(liste.length, 8); ende.writeUInt16LE(liste.length, 10); ende.writeUInt32LE(zl, 12); ende.writeUInt32LE(pos, 16);
  return Buffer.concat([...teile, ...zentral, ende]);
}
function crc32(b) {
  const t = crc32.t || (crc32.t = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }));
  let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = t[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

module.exports = { zip };
