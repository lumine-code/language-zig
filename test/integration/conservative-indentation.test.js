const { describe, beforeEach, afterEach, it } = require("node:test");
const assert = require("node:assert/strict");
describe("zig conservative indentation", () => {
  let editor;
  beforeEach(async () => {
    editor = null;

    await lumine.packages.activatePackage("language-zig");
  });
  afterEach(() => editor?.destroy());
  async function start(file, text) {
    if (!editor || !editor.getPath()?.endsWith(file)) {
      editor?.destroy();
      editor = await lumine.workspace.open(file);
    }
    editor.update({ autoIndent: true, tabLength: 2, softTabs: true });
    editor.setText(text);
    assert.equal(await editor.whenGrammarSettled(), true);
  }
  describe("zig", () => {
    it("indents Enter inside a block", async () => {
      await start("indentation.zig", "pub fn main() void {\n}");
      editor.setCursorBufferPosition([0, Infinity]);
      await editor.insertNewline();
      assert.equal(editor.lineTextForBufferRow(1), "  ");
    });
    it("dedents a typed closing brace", async () => {
      await start("indentation.zig", "pub fn main() void {\n  run();\n  ");
      editor.setCursorBufferPosition([2, Infinity]);
      await editor.insertText("}", { autoIndent: true, autoDecreaseIndent: true });
      await editor.whenGrammarSettled();
      assert.equal(editor.lineTextForBufferRow(2), "}");
    });
    it("reindents a body and its closing delimiter once", async () => {
      await start("indentation.zig", "pub fn main() void {\nrun();\n}");
      await editor.autoIndentBufferRows(0, 2);
      assert.equal(editor.getText(), "pub fn main() void {\n  run();\n}");
    });
    it("does not add indent after a complete one-line block or delimiters in a comment", async () => {
      for (const text of ["pub fn main() void { run(); }", "// { [ ("]) {
        await start("indentation.zig", text);
        editor.moveToEndOfLine();
        await editor.insertNewline();
        assert.equal(editor.lineTextForBufferRow(1), "");
      }
    });
    it("preserves multiline literal whitespace during reindent", async () => {
      const source = "const value =\n    \\\\first\n        \\\\{ [ (\n    \\\\last\n;";
      await start("indentation.zig", source);
      await editor.autoIndentBufferRows(0, editor.getLastBufferRow());
      assert.deepEqual(editor.getText().split("\n").slice(1, 4), source.split("\n").slice(1, 4));
    });
  });

  it("does not infer indentation from an unfinished declaration", async () => {
    await start("declaration.zig", "const value =");
    editor.setCursorBufferPosition([0, Infinity]);
    await editor.insertNewline();
    assert.equal(editor.lineTextForBufferRow(1), "");
  });
});
