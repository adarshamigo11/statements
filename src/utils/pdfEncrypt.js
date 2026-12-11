// PDF Standard Security Handler — V4 / R4 with AESV2 (AES-128-CBC),
// empty user + owner password, P = -4 (all permissions allowed),
// EncryptMetadata = true. Reproduces the encryption iText 7 writes so a
// metadata viewer reports the same handler/cipher as the reference PDF.
//
// O is derived from passwords only (empty here) so it is deterministic and
// matches iText's O byte-for-byte; U depends on the file /ID (random per
// export) so it differs, which is expected for an empty-password file.
import { PDFName, PDFNumber, PDFString, PDFHexString, PDFRawStream, PDFDict, PDFArray } from "pdf-lib";

// 32-byte password padding string (PDF spec, Algorithm 2).
const PAD = new Uint8Array([
  0x28, 0xBF, 0x4E, 0x5E, 0x4E, 0x75, 0x8A, 0x41, 0x64, 0x00, 0x4E, 0x56, 0xFF, 0xFA, 0x01, 0x08,
  0x2E, 0x2E, 0x00, 0xB6, 0xD0, 0x68, 0x3E, 0x80, 0x2F, 0x0C, 0xA9, 0xFE, 0x64, 0x53, 0x69, 0x7A,
]);

// ---- MD5 (returns 16-byte Uint8Array) ----
function md5(input) {
  const msg = input;
  function rl(x, c) { return (x << c) | (x >>> (32 - c)); }
  function add(a, b) { return (a + b) | 0; }
  const s = [7,12,17,22,7,12,17,22,7,12,17,22,7,12,17,22,
    5,9,14,20,5,9,14,20,5,9,14,20,5,9,14,20,
    4,11,16,23,4,11,16,23,4,11,16,23,4,11,16,23,
    6,10,15,21,6,10,15,21,6,10,15,21,6,10,15,21];
  const K = [];
  for (let i = 0; i < 64; i++) K[i] = (Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296)) | 0;
  const ml = msg.length;
  const withOne = ml + 1;
  let padLen = (56 - (withOne % 64) + 64) % 64;
  const total = withOne + padLen + 8;
  const buf = new Uint8Array(total);
  buf.set(msg, 0);
  buf[ml] = 0x80;
  const bitLen = ml * 8;
  // little-endian 64-bit length
  buf[total - 8] = bitLen & 0xff;
  buf[total - 7] = (bitLen >>> 8) & 0xff;
  buf[total - 6] = (bitLen >>> 16) & 0xff;
  buf[total - 5] = (bitLen >>> 24) & 0xff;
  let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
  for (let off = 0; off < total; off += 64) {
    const M = new Array(16);
    for (let i = 0; i < 16; i++) {
      M[i] = buf[off + i*4] | (buf[off + i*4 + 1] << 8) | (buf[off + i*4 + 2] << 16) | (buf[off + i*4 + 3] << 24);
    }
    let A = a0, B = b0, C = c0, D = d0;
    for (let i = 0; i < 64; i++) {
      let F, g;
      if (i < 16) { F = (B & C) | (~B & D); g = i; }
      else if (i < 32) { F = (D & B) | (~D & C); g = (5*i + 1) % 16; }
      else if (i < 48) { F = B ^ C ^ D; g = (3*i + 5) % 16; }
      else { F = C ^ (B | ~D); g = (7*i) % 16; }
      F = add(add(add(F, A), K[i]), M[g]);
      A = D; D = C; C = B;
      B = add(B, rl(F, s[i]));
    }
    a0 = add(a0, A); b0 = add(b0, B); c0 = add(c0, C); d0 = add(d0, D);
  }
  const out = new Uint8Array(16);
  [a0, b0, c0, d0].forEach((v, i) => {
    out[i*4] = v & 0xff; out[i*4+1] = (v >>> 8) & 0xff; out[i*4+2] = (v >>> 16) & 0xff; out[i*4+3] = (v >>> 24) & 0xff;
  });
  return out;
}

// ---- RC4 ----
function rc4(key, data) {
  const S = new Uint8Array(256);
  for (let i = 0; i < 256; i++) S[i] = i;
  let j = 0;
  for (let i = 0; i < 256; i++) {
    j = (j + S[i] + key[i % key.length]) & 0xff;
    const t = S[i]; S[i] = S[j]; S[j] = t;
  }
  const out = new Uint8Array(data.length);
  let i = 0; j = 0;
  for (let n = 0; n < data.length; n++) {
    i = (i + 1) & 0xff;
    j = (j + S[i]) & 0xff;
    const t = S[i]; S[i] = S[j]; S[j] = t;
    out[n] = data[n] ^ S[(S[i] + S[j]) & 0xff];
  }
  return out;
}

function concat(...arrs) {
  let len = 0; arrs.forEach((a) => (len += a.length));
  const out = new Uint8Array(len);
  let o = 0; arrs.forEach((a) => { out.set(a, o); o += a.length; });
  return out;
}
const hex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0").toUpperCase()).join("");
const latin1 = (str) => { const u = new Uint8Array(str.length); for (let i = 0; i < str.length; i++) u[i] = str.charCodeAt(i) & 0xff; return u; };

// Owner string /O (Algorithm 3, R>=3, empty owner & user passwords).
function computeO() {
  let rc4key = md5(PAD);
  for (let i = 0; i < 50; i++) rc4key = md5(rc4key.subarray(0, 16));
  rc4key = rc4key.subarray(0, 16);
  let o = PAD.slice();
  for (let i = 0; i < 20; i++) {
    const k = new Uint8Array(16);
    for (let b = 0; b < 16; b++) k[b] = rc4key[b] ^ i;
    o = rc4(k, o);
  }
  return o; // 32 bytes
}

// File encryption key (Algorithm 2, R>=3, EncryptMetadata=true) — 128-bit.
function computeKey(O, P, id0) {
  const pbytes = new Uint8Array([P & 0xff, (P >>> 8) & 0xff, (P >>> 16) & 0xff, (P >>> 24) & 0xff]);
  let k = md5(concat(PAD, O, pbytes, id0));
  for (let i = 0; i < 50; i++) k = md5(k.subarray(0, 16));
  return k.subarray(0, 16);
}

// User string /U (Algorithm 5, R>=3).
function computeU(key, id0) {
  let v = md5(concat(PAD, id0));
  v = rc4(key, v);
  for (let i = 1; i <= 19; i++) {
    const k = new Uint8Array(16);
    for (let b = 0; b < 16; b++) k[b] = key[b] ^ i;
    v = rc4(k, v);
  }
  return concat(v.subarray(0, 16), new Uint8Array(16)); // 32 bytes
}

// Per-object key for AESV2 (Algorithm 1, with the extra "sAlT" suffix).
function objectKey(fileKey, objNum, gen) {
  const ext = new Uint8Array([
    objNum & 0xff, (objNum >>> 8) & 0xff, (objNum >>> 16) & 0xff,
    gen & 0xff, (gen >>> 8) & 0xff,
    0x73, 0x41, 0x6C, 0x54, // "sAlT"
  ]);
  const k = md5(concat(fileKey, ext));
  return k.subarray(0, Math.min(fileKey.length + 5, 16)); // 16 for 128-bit
}

async function aesEncrypt(objKey, data) {
  const iv = new Uint8Array(16);
  crypto.getRandomValues(iv);
  const ck = await crypto.subtle.importKey("raw", objKey, { name: "AES-CBC" }, false, ["encrypt"]);
  const ct = await crypto.subtle.encrypt({ name: "AES-CBC", iv }, ck, data); // PKCS7 padded
  return concat(iv, new Uint8Array(ct));
}

// Plaintext bytes of a pdf-lib string object as it would be serialized.
function stringBytes(obj) {
  if (obj instanceof PDFHexString) {
    const h = obj.asString ? obj.asString() : String(obj); // hex digits
    const clean = h.replace(/[^0-9A-Fa-f]/g, "");
    const u = new Uint8Array(clean.length / 2);
    for (let i = 0; i < u.length; i++) u[i] = parseInt(clean.substr(i*2, 2), 16);
    return u;
  }
  // PDFString — Latin1 bytes of its value.
  const val = obj.value !== undefined ? obj.value : obj.asString();
  return latin1(val);
}

/**
 * Encrypt every string and stream of `doc` in place (AESV2) and install the
 * /Encrypt dictionary. `id0` is the first /ID element bytes (16). Must be the
 * last mutation before doc.save(); strings become PDFHexString ciphertext.
 */
export async function encryptAESv2(doc, id0) {
  const P = -4;
  const O = computeO();
  const fileKey = computeKey(O, P, id0);
  const U = computeU(fileKey, id0);

  // Register /Encrypt first so its own ref/number is known and we can skip it.
  const encDict = doc.context.obj({
    Filter: PDFName.of("Standard"),
    V: 4,
    R: 4,
    Length: 128,
    P,
    O: PDFHexString.of(hex(O)),
    U: PDFHexString.of(hex(U)),
    CF: doc.context.obj({
      StdCF: doc.context.obj({ CFM: PDFName.of("AESV2"), Length: 128 }),
    }),
    StmF: PDFName.of("StdCF"),
    StrF: PDFName.of("StdCF"),
  });
  const encRef = doc.context.register(encDict);

  // Recursively encrypt strings inside a container (dict/array) with objKey.
  const visitContainer = async (node, objKey) => {
    if (node instanceof PDFDict) {
      for (const [k, v] of node.entries()) {
        if (v instanceof PDFString || v instanceof PDFHexString) {
          const enc = await aesEncrypt(objKey, stringBytes(v));
          node.set(k, PDFHexString.of(hex(enc)));
        } else if (v instanceof PDFDict || v instanceof PDFArray) {
          await visitContainer(v, objKey);
        }
      }
    } else if (node instanceof PDFArray) {
      for (let i = 0; i < node.size(); i++) {
        const v = node.get(i);
        if (v instanceof PDFString || v instanceof PDFHexString) {
          const enc = await aesEncrypt(objKey, stringBytes(v));
          node.set(i, PDFHexString.of(hex(enc)));
        } else if (v instanceof PDFDict || v instanceof PDFArray) {
          await visitContainer(v, objKey);
        }
      }
    }
  };

  for (const [ref, obj] of doc.context.enumerateIndirectObjects()) {
    if (ref === encRef) continue;
    const objKey = objectKey(fileKey, ref.objectNumber, ref.generationNumber);
    if (obj instanceof PDFRawStream) {
      // Encrypt the (already filter-encoded) stream bytes, then its dict strings.
      const enc = await aesEncrypt(objKey, obj.contents);
      obj.contents = enc;
      obj.dict.set(PDFName.of("Length"), PDFNumber.of(enc.length));
      await visitContainer(obj.dict, objKey);
    } else if (obj instanceof PDFDict || obj instanceof PDFArray) {
      await visitContainer(obj, objKey);
    } else if (obj instanceof PDFString || obj instanceof PDFHexString) {
      const enc = await aesEncrypt(objKey, stringBytes(obj));
      doc.context.assign(ref, PDFHexString.of(hex(enc)));
    }
  }

  doc.context.trailerInfo.Encrypt = encRef;
}
