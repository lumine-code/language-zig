const { describe, beforeEach, afterEach, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { Point } = require("lumine");

describe("Zig highlight query locality", () => {
  let editor;

  beforeEach(async () => {
    await lumine.packages.activatePackage("language-zig");
    editor = await lumine.workspace.open();
    editor.setGrammar(lumine.grammars.grammarForScopeName("source.zig"));
  });

  afterEach(() => editor?.destroy());

  async function setUp(text) {
    editor.setText(text);
    await editor.languageMode.ready;
    await editor.languageMode.atTransactionEnd();
  }

  async function tileCaptures() {
    const query = await editor.getGrammar().getQuery("highlightsQuery");
    return query.captures(editor.languageMode.tree.rootNode, {
      startPosition: new Point(2998, 0),
      endPosition: new Point(3004, 0),
    });
  }

  it("keeps initializer members local inside a 6000-row initializer", async () => {
    const query = fs.readFileSync(
      path.join(__dirname, "../..", "grammars", "zig-highlights.scm"),
      "utf8",
    );
    assert.ok(!query.includes("(initializer_list\n  (assignment_expression"));

    await setUp("const value = .{ .field = other }; ");
    assert.ok(
      editor
        .scopeDescriptorForBufferPosition([0, 18])
        .getScopesArray()
        .includes("variable.other.member.zig"),
    );

    const lines = ["const value = .{"];
    for (let i = 0; i < 6000; i++) lines.push(`  .field_${i} = value_${i},`);
    lines.push("};");
    await setUp(lines.join("\r\n"));
    assert.equal(editor.languageMode.tree.rootNode.hasError, false);
    assert.ok((await tileCaptures()).length <= 96);
  });
});
