const { describe, beforeEach, afterEach, it } = require("node:test");
const assert = require("node:assert/strict");
describe("Zig identifier highlighting", () => {
  let editor;

  beforeEach(async (t) => {
    for (const method of ["openExternal", "openPath", "showItemInFolder", "openApplication"])
      t.mock.method(lumine.shell, method, async () => {});
    t.mock.method(lumine.application, "openWindow", async () => {});
    const pack = await lumine.packages.activatePackage("language-zig");
    await pack.resourceLoadPromise;
    editor = await lumine.workspace.open();
    editor.setGrammar(lumine.grammars.grammarForScopeName("source.zig"));
  });

  afterEach(() => editor?.destroy());

  async function highlight(text) {
    editor.setText(text);
    await editor.languageMode.ready;
    await editor.languageMode.atTransactionEnd();
    assert.equal(
      editor.languageMode.tree.rootNode.hasError,
      false,
      editor.languageMode.tree.rootNode.toString(),
    );
  }

  function scopesAt(word) {
    const column = editor.lineTextForBufferRow(0).indexOf(word);
    assert.ok(column >= 0);
    return editor.scopeDescriptorForBufferPosition([0, column]).getScopesArray();
  }

  it("keeps a lowercase local variable out of type and constant colors", async () => {
    await highlight("fn read() void { var counter = 0; counter += 1; }");
    const scopes = scopesAt("counter");
    assert.ok(scopes.includes("variable.other.zig"));
    assert.ok(!scopes.includes("support.type.zig"));
    assert.ok(!scopes.includes("constant.other.zig"));
  });

  it("keeps a lowercase parameter out of type and constant colors", async () => {
    await highlight("fn read(value: u32) u32 { return value; }");
    const scopes = scopesAt("value");
    assert.ok(scopes.includes("variable.parameter.zig"));
    assert.ok(!scopes.includes("support.type.zig"));
    assert.ok(!scopes.includes("constant.other.zig"));
  });

  it("preserves named types, uppercase constants and built-in type colors", async () => {
    await highlight(
      "fn read() void { const Widget = struct { value: u32 }; const MAX_SIZE = 12; const count: u32 = MAX_SIZE; }",
    );
    assert.ok(scopesAt("Widget").includes("support.type.zig"));
    assert.ok(scopesAt("MAX_SIZE").includes("constant.other.zig"));
    assert.ok(scopesAt("u32").includes("support.type.builtin.zig"));
  });
});
