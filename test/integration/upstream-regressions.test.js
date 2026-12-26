const { describe, beforeEach, afterEach, it } = require("node:test");
const assert = require("node:assert/strict");
describe("Zig upstream query regressions", () => {
  let editor;

  beforeEach(async () => {
    await lumine.packages.activatePackage("language-zig");
    editor = await lumine.workspace.open();
    editor.setGrammar(lumine.grammars.grammarForScopeName("source.zig"));
  });

  afterEach(() => editor?.destroy());

  it("folds a multiline function call", async () => {
    editor.setText("const value = create(\n    first,\n    second,\n);\n");
    assert.equal(await editor.whenGrammarSettled(), true);
    editor.foldBufferRow(0);
    assert.equal(editor.isFoldedAtBufferRow(0), true);
  });

  it("highlights captured payload names as parameters", async () => {
    editor.setText("fn f(value: ?u32) void { if (value) |item| { _ = item; } }\n");
    assert.equal(await editor.whenGrammarSettled(), true);
    const column = editor.lineTextForBufferRow(0).indexOf("item");
    assert.ok(
      editor
        .scopeDescriptorForBufferPosition([0, column])
        .getScopesArray()
        .includes("variable.parameter.zig"),
    );
  });
});
