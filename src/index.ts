type Replacer = ((key: string, value: any) => any) | (string | number)[] | null;
type Space = string | number;

/**
 * Builds a map of key orders for each level in the object hierarchy.
 * Uses path-based keys to track ordering at different nesting levels.
 * For arrays, uses `[]` as a wildcard to apply ordering to all array items.
 */
function buildKeyOrderMap(
  obj: any,
  path: string = '$',
  orderMap: Map<string, string[]> = new Map()
): Map<string, string[]> {
  if (typeof obj !== 'object' || obj === null) {
    return orderMap;
  }

  if (Array.isArray(obj)) {
    // For arrays, process first item and use `[]` as wildcard path
    if (obj.length > 0) {
      buildKeyOrderMap(obj[0], `${path}[]`, orderMap);
    }
    return orderMap;
  }

  const keys = Object.keys(obj);
  orderMap.set(path, keys);

  for (const key of keys) {
    buildKeyOrderMap(obj[key], `${path}.${key}`, orderMap);
  }

  return orderMap;
}

/**
 * Check if a value is a plain object (not an array, Date, RegExp, etc.)
 */
function isPlainObject(value: any): boolean {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * Recursively reorders object keys based on the reference key order map.
 * Keys present in reference come first (in reference order), then remaining keys alphabetically.
 */
function reorderKeys(
  obj: any,
  orderMap: Map<string, string[]>,
  path: string = '$'
): any {
  if (!isPlainObject(obj) && !Array.isArray(obj)) {
    return obj;
  }

  if (Array.isArray(obj)) {
    // Use `[]` wildcard path for all array items
    return obj.map((item) => reorderKeys(item, orderMap, `${path}[]`));
  }

  const referenceOrder = orderMap.get(path) || [];
  const objKeys = Object.keys(obj);

  // Order keys: reference order first, then remaining keys alphabetically
  const orderedKeys = [
    ...referenceOrder.filter((k) => objKeys.includes(k)),
    ...objKeys.filter((k) => !referenceOrder.includes(k)).sort(),
  ];

  const result: any = {};
  for (const key of orderedKeys) {
    result[key] = reorderKeys(obj[key], orderMap, `${path}.${key}`);
  }

  return result;
}

/**
 * Creates a stringify function that uses the key order from a reference object.
 *
 * @param referenceObj - The object whose key order should be preserved
 * @returns A stringify function with the same signature as JSON.stringify
 *
 * @example
 * const stringify = stringifier({ z: 1, a: 2, m: 3 });
 * stringify({ a: 10, z: 20, m: 30 }); // '{"z":20,"a":10,"m":30}'
 * stringify({ a: 5, m: 6 }); // '{"a":5,"m":6}'
 */
export function stringifier(referenceObj: any) {
  const orderMap = buildKeyOrderMap(referenceObj);

  return (obj: any, replacer?: Replacer, space?: Space): string => {
    const reordered = reorderKeys(obj, orderMap);
    return JSON.stringify(
      reordered,
      replacer as Parameters<typeof JSON.stringify>[1],
      space
    );
  };
}

/**
 * Stringify an object using a reference object's key order.
 *
 * @param obj - The object to stringify
 * @param referenceObj - The object whose key order should be used
 * @param replacer - Optional replacer function or array (same as JSON.stringify)
 * @param space - Optional spacing for pretty-printing (same as JSON.stringify)
 * @returns JSON string with keys ordered according to the reference
 *
 * @example
 * stringify({ a: 10, z: 20, m: 30 }, { z: 1, a: 2, m: 3 }); // '{"z":20,"a":10,"m":30}'
 */
export function stringify(
  obj: any,
  referenceObj: any,
  replacer?: Replacer,
  space?: Space
): string {
  return stringifier(referenceObj)(obj, replacer, space);
}
