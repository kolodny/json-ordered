import { test, describe } from 'node:test';
import assert from 'node:assert';
import { stringify, stringifier } from '../src';

describe('json-ordered', () => {
  describe('stringify', () => {
    test('preserves key order from reference object', () => {
      const reference = { z: 1, a: 2, m: 3 };
      const target = { a: 10, z: 20, m: 30 };

      const result = stringify(target, reference);

      assert.strictEqual(result, '{"z":20,"a":10,"m":30}');
    });

    test('appends keys not in reference alphabetically', () => {
      const reference = { z: 1, a: 2 };
      const target = { a: 10, z: 20, m: 30, b: 40 };

      const result = stringify(target, reference);

      assert.strictEqual(result, '{"z":20,"a":10,"b":40,"m":30}');
    });

    test('handles keys in target that are missing from reference', () => {
      const reference = { a: 1, b: 2, c: 3 };
      const target = { a: 10, c: 30 };

      const result = stringify(target, reference);

      assert.strictEqual(result, '{"a":10,"c":30}');
    });

    test('preserves key order in nested objects', () => {
      const reference = {
        z: 1,
        config: { port: 8080, host: 'localhost', timeout: 5000 },
        a: 2,
      };
      const target = {
        a: 100,
        config: { timeout: 3000, host: '0.0.0.0', port: 9000 },
        z: 200,
      };

      const result = stringify(target, reference);

      assert.strictEqual(
        result,
        '{"z":200,"config":{"port":9000,"host":"0.0.0.0","timeout":3000},"a":100}'
      );
    });

    test('appends new keys in nested objects alphabetically', () => {
      const reference = {
        config: { port: 8080, host: 'localhost' },
      };
      const target = {
        config: { host: '0.0.0.0', port: 9000, ssl: true, timeout: 3000 },
      };

      const result = stringify(target, reference);

      assert.strictEqual(
        result,
        '{"config":{"port":9000,"host":"0.0.0.0","ssl":true,"timeout":3000}}'
      );
    });

    test('handles deeply nested objects', () => {
      const reference = {
        a: {
          b: {
            c: {
              z: 1,
              y: 2,
              x: 3,
            },
          },
        },
      };
      const target = {
        a: {
          b: {
            c: {
              x: 10,
              y: 20,
              z: 30,
            },
          },
        },
      };

      const result = stringify(target, reference);

      assert.strictEqual(result, '{"a":{"b":{"c":{"z":30,"y":20,"x":10}}}}');
    });

    test('handles arrays in objects', () => {
      const reference = { b: 1, a: [1, 2, 3] };
      const target = { a: [4, 5], b: 2 };

      const result = stringify(target, reference);

      assert.strictEqual(result, '{"b":2,"a":[4,5]}');
    });

    test('handles arrays of objects', () => {
      const reference = {
        items: [{ z: 1, a: 2 }],
      };
      const target = {
        items: [
          { a: 10, z: 20 },
          { a: 30, z: 40 },
        ],
      };

      const result = stringify(target, reference);

      assert.strictEqual(result, '{"items":[{"z":20,"a":10},{"z":40,"a":30}]}');
    });

    test('handles empty objects', () => {
      const reference = { a: 1 };
      const target = {};

      const result = stringify(target, reference);

      assert.strictEqual(result, '{}');
    });

    test('handles empty reference', () => {
      const reference = {};
      const target = { z: 1, a: 2, m: 3 };

      const result = stringify(target, reference);

      assert.strictEqual(result, '{"a":2,"m":3,"z":1}');
    });

    test('handles null values', () => {
      const reference = { a: 1, b: 2 };
      const target = { b: null, a: 3 };

      const result = stringify(target, reference);

      assert.strictEqual(result, '{"a":3,"b":null}');
    });

    test('handles undefined values (omitted in JSON)', () => {
      const reference = { a: 1, b: 2, c: 3 };
      const target = { c: 30, a: 10, b: undefined };

      const result = stringify(target, reference);

      assert.strictEqual(result, '{"a":10,"c":30}');
    });

    test('handles boolean values', () => {
      const reference = { z: true, a: false };
      const target = { a: true, z: false };

      const result = stringify(target, reference);

      assert.strictEqual(result, '{"z":false,"a":true}');
    });

    test('handles number values including zero', () => {
      const reference = { a: 1, b: 2, c: 3 };
      const target = { c: 0, b: -1, a: 3.14 };

      const result = stringify(target, reference);

      assert.strictEqual(result, '{"a":3.14,"b":-1,"c":0}');
    });

    test('supports pretty printing with space parameter', () => {
      const reference = { z: 1, a: 2 };
      const target = { a: 10, z: 20 };

      const result = stringify(target, reference, null, 2);

      assert.strictEqual(result, '{\n  "z": 20,\n  "a": 10\n}');
    });

    test('handles mixed nesting levels', () => {
      const reference = {
        top: { z: 1, a: 2 },
        simple: 'value',
      };
      const target = {
        simple: 'other',
        top: { a: 20, z: 10, new: 'key' },
        extra: 'field',
      };

      const result = stringify(target, reference);

      assert.strictEqual(
        result,
        '{"top":{"z":10,"a":20,"new":"key"},"simple":"other","extra":"field"}'
      );
    });
  });

  describe('stringifier', () => {
    test('creates reusable stringify function', () => {
      const stringify = stringifier({ name: '', age: 0, city: '' });

      const result1 = stringify({
        city: 'NYC',
        name: 'Alice',
        age: 30,
      });
      const result2 = stringify({ age: 25, city: 'LA', name: 'Bob' });

      assert.strictEqual(result1, '{"name":"Alice","age":30,"city":"NYC"}');
      assert.strictEqual(result2, '{"name":"Bob","age":25,"city":"LA"}');
    });

    test('handles objects with extra keys', () => {
      const stringify = stringifier({ a: 1, b: 2 });

      const result = stringify({ b: 20, a: 10, c: 30, d: 40 });

      assert.strictEqual(result, '{"a":10,"b":20,"c":30,"d":40}');
    });

    test('handles objects with missing keys', () => {
      const stringify = stringifier({ a: 1, b: 2, c: 3 });

      const result = stringify({ b: 20, c: 30 });

      assert.strictEqual(result, '{"b":20,"c":30}');
    });

    test('handles nested objects consistently', () => {
      const stringify = stringifier({
        user: { name: '', id: 0 },
      });

      const result1 = stringify({ user: { id: 1, name: 'Alice' } });
      const result2 = stringify({ user: { id: 2, name: 'Bob' } });

      assert.strictEqual(result1, '{"user":{"name":"Alice","id":1}}');
      assert.strictEqual(result2, '{"user":{"name":"Bob","id":2}}');
    });

    test('supports pretty printing', () => {
      const stringify = stringifier({ z: 1, a: 2 });

      const result = stringify({ a: 10, z: 20 }, null, 2);

      assert.strictEqual(result, '{\n  "z": 20,\n  "a": 10\n}');
    });

    test('supports replacer function', () => {
      const stringify = stringifier({ z: 1, a: 2, m: 3 });

      const result = stringify(
        { a: 10, z: 20, m: 30 },
        (key: string, value: unknown) => (key === 'm' ? undefined : value),
      );

      assert.strictEqual(result, '{"z":20,"a":10}');
    });

    test('supports replacer array', () => {
      const stringify = stringifier({ z: 1, a: 2, m: 3 });

      const result = stringify({ a: 10, z: 20, m: 30 }, ['z', 'a']);

      assert.strictEqual(result, '{"z":20,"a":10}');
    });

    test('supports replacer and space together', () => {
      const stringify = stringifier({ z: 1, a: 2, m: 3 });

      const result = stringify(
        { a: 10, z: 20, m: 30 },
        (key: string, value: unknown) => (key === 'm' ? undefined : value),
        2
      );

      assert.strictEqual(result, '{\n  "z": 20,\n  "a": 10\n}');
    });
  });

  describe('edge cases', () => {
    test('handles objects with numeric keys (JS always sorts numeric keys)', () => {
      // Note: JavaScript always returns numeric keys in ascending numeric order
      // This is a language limitation that cannot be overridden
      const reference = { '2': 'b', '1': 'a', '3': 'c' };
      const target = { '1': 'x', '2': 'y', '3': 'z' };

      const result = stringify(target, reference);

      // Numeric keys are always sorted numerically by JS, regardless of insertion order
      assert.strictEqual(result, '{"1":"x","2":"y","3":"z"}');
    });

    test('handles objects with special character keys', () => {
      const reference = { 'key-with-dash': 1, 'key.with.dot': 2 };
      const target = { 'key.with.dot': 20, 'key-with-dash': 10 };

      const result = stringify(target, reference);

      assert.strictEqual(result, '{"key-with-dash":10,"key.with.dot":20}');
    });

    test('handles objects with empty string keys', () => {
      const reference = { '': 1, a: 2 };
      const target = { a: 20, '': 10 };

      const result = stringify(target, reference);

      assert.strictEqual(result, '{"":10,"a":20}');
    });

    test('handles Date objects (serialized as ISO strings)', () => {
      const reference = { date: new Date('2024-01-01'), name: 'test' };
      const target = {
        name: 'demo',
        date: new Date('2024-12-31T00:00:00.000Z'),
      };

      const result = stringify(target, reference);

      // Date objects are serialized as ISO strings by JSON.stringify
      // Verify date key comes before name (reference order) and date value is present
      const parsed = JSON.parse(result);
      assert.strictEqual(parsed.name, 'demo');
      assert.ok(parsed.date.startsWith('2024-12-31'));
      assert.ok(result.indexOf('"date"') < result.indexOf('"name"'));
    });

    test('handles reference with only primitive values', () => {
      const reference = { z: 'string', a: 123, m: true };
      const target = { a: 456, z: 'value', m: false };

      const result = stringify(target, reference);

      assert.strictEqual(result, '{"z":"value","a":456,"m":false}');
    });

    test('handles very deep nesting', () => {
      const reference = {
        l1: {
          l2: {
            l3: {
              l4: {
                l5: { z: 1, a: 2 },
              },
            },
          },
        },
      };
      const target = {
        l1: {
          l2: {
            l3: {
              l4: {
                l5: { a: 20, z: 10 },
              },
            },
          },
        },
      };

      const result = stringify(target, reference);

      assert.strictEqual(
        result,
        '{"l1":{"l2":{"l3":{"l4":{"l5":{"z":10,"a":20}}}}}}'
      );
    });

    test('handles completely different structure in target', () => {
      const reference = { a: { b: 1 } };
      const target = { x: { y: 2 } };

      const result = stringify(target, reference);

      assert.strictEqual(result, '{"x":{"y":2}}');
    });

    test('handles arrays with different lengths', () => {
      const reference = { items: [1, 2, 3, 4, 5] };
      const target = { items: [10, 20] };

      const result = stringify(target, reference);

      assert.strictEqual(result, '{"items":[10,20]}');
    });

    test('handles mixed arrays and objects', () => {
      const reference = {
        data: [
          { z: 1, a: 2 },
          { z: 3, a: 4 },
        ],
      };
      const target = {
        data: [
          { a: 10, z: 20 },
          { a: 30, z: 40 },
          { a: 50, z: 60 },
        ],
      };

      const result = stringify(target, reference);

      assert.strictEqual(
        result,
        '{"data":[{"z":20,"a":10},{"z":40,"a":30},{"z":60,"a":50}]}'
      );
    });
  });
});
