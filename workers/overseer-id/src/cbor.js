// Minimal, strict RFC 8949 CBOR decoder for WebAuthn attestationObject & COSE keys.
// Zero external dependencies; runs identically in Cloudflare Workers and Node.js.

const textDecoder = new TextDecoder('utf-8', { fatal: true });

export function decodeCBORFirst(bytes, startOffset = 0) {
  if (!(bytes instanceof Uint8Array)) {
    throw new Error('CBOR input must be Uint8Array');
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = startOffset;

  function readUint(addl) {
    if (addl < 24) return addl;
    if (addl === 24) {
      if (offset + 1 > bytes.length) throw new Error('CBOR truncated uint8');
      return bytes[offset++];
    }
    if (addl === 25) {
      if (offset + 2 > bytes.length) throw new Error('CBOR truncated uint16');
      const v = view.getUint16(offset, false);
      offset += 2;
      return v;
    }
    if (addl === 26) {
      if (offset + 4 > bytes.length) throw new Error('CBOR truncated uint32');
      const v = view.getUint32(offset, false);
      offset += 4;
      return v;
    }
    if (addl === 27) {
      if (offset + 8 > bytes.length) throw new Error('CBOR truncated uint64');
      const hi = view.getUint32(offset, false);
      const lo = view.getUint32(offset + 4, false);
      offset += 8;
      const v = hi * 0x100000000 + lo;
      if (!Number.isSafeInteger(v)) throw new Error('CBOR uint64 exceeds safe integer');
      return v;
    }
    throw new Error(`CBOR unsupported additional info: ${addl}`);
  }

  function decodeItem(depth) {
    if (depth > 32) throw new Error('CBOR nesting too deep');
    if (offset >= bytes.length) throw new Error('CBOR unexpected EOF');
    const head = bytes[offset++];
    const major = head >> 5;
    const addl = head & 0x1f;

    switch (major) {
      case 0: // unsigned int
        return readUint(addl);
      case 1: // negative int
        return -1 - readUint(addl);
      case 2: { // byte string
        const len = readUint(addl);
        if (offset + len > bytes.length) throw new Error('CBOR truncated bstr');
        const slice = bytes.slice(offset, offset + len);
        offset += len;
        return slice;
      }
      case 3: { // text string
        const len = readUint(addl);
        if (offset + len > bytes.length) throw new Error('CBOR truncated tstr');
        const str = textDecoder.decode(bytes.subarray(offset, offset + len));
        offset += len;
        return str;
      }
      case 4: { // array
        const len = readUint(addl);
        const arr = new Array(len);
        for (let i = 0; i < len; i++) arr[i] = decodeItem(depth + 1);
        return arr;
      }
      case 5: { // map (use Map so negative integer COSE keys like -1, -2, -3 stay exact)
        const len = readUint(addl);
        const map = new Map();
        for (let i = 0; i < len; i++) {
          const k = decodeItem(depth + 1);
          const v = decodeItem(depth + 1);
          map.set(k, v);
        }
        return map;
      }
      case 6: { // tag (unwrap)
        readUint(addl);
        return decodeItem(depth + 1);
      }
      case 7: { // simple values
        if (addl === 20) return false;
        if (addl === 21) return true;
        if (addl === 22) return null;
        if (addl === 23) return undefined;
        throw new Error(`CBOR unsupported simple value: ${addl}`);
      }
      default:
        throw new Error(`CBOR unsupported major type: ${major}`);
    }
  }

  const value = decodeItem(0);
  return { value, bytesRead: offset - startOffset, nextOffset: offset };
}

export function decodeCBOR(bytes) {
  const { value, nextOffset } = decodeCBORFirst(bytes, 0);
  if (nextOffset !== bytes.length) {
    throw new Error(`CBOR trailing bytes: ${bytes.length - nextOffset}`);
  }
  return value;
}
