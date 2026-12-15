import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { apply, inject, name } from "../dist/index.js";
import { SBTD_SECTION_TEXT } from "../dist/section.js";

const pkgRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const candidateVersion = "0.2.0-rc.5";

test("插件加载时打印 T0 stub 日志并注册非空中文 sbtd section", () => {
  const logs = [];
  const original = console.log;
  console.log = (...args) => {
    logs.push(args.join(" "));
  };
  const sections = [];
  try {
    apply({
      systemPrompt: {
        section(opts) {
          sections.push(opts);
        },
      },
      tools: {
        register() {},
      },
      on() {},
    });
  } finally {
    console.log = original;
  }

  assert.equal(name, "dsh-sbtd");
  assert.deepEqual([...inject], ["tools", "systemPrompt", "commands"]);
  assert.deepEqual(logs, ["[dsh-sbtd] plugin loaded (T0 stub)"]);
  assert.deepEqual(sections, [
    { name: "sbtd", order: 50, text: SBTD_SECTION_TEXT },
  ]);
  assert.ok(sections[0].text.length > 0);
});

for (const filename of ["README.md", "README.zh.md"]) {
  test(`${filename} 说明 0.2.0-rc.2 下限、0.3.0-rc.2 开发宿主与 @next 安装命令`, () => {
    const readme = readFileSync(join(pkgRoot, filename), "utf8");

    assert.match(readme, /@deepseek-ai\/dsh@0\.2\.0-rc\.2/);
    assert.match(readme, /@deepseek-ai\/dsh@0\.3\.0-rc\.2/);
    assert.match(readme, /dsh plugin --profile web add @kunolu\/dsh-sbtd@next/);
    assert.doesNotMatch(
      readme,
      /dsh plugin --profile web add @kunolu\/dsh-sbtd(?!@next)/,
    );
    assert.doesNotMatch(
      readme,
      /\/absolute\/path\/to\/sbtd-plugins\/packages\/dsh-sbtd/,
    );
    assert.doesNotMatch(readme, /0\.1\.0-rc\.7|0\.1\.2-alpha/);
  });

  test(`${filename} 区分未发布候选和已发布版本`, () => {
    const readme = readFileSync(join(pkgRoot, filename), "utf8");
    const chinese = filename === "README.zh.md";
    const candidate = `| \`${candidateVersion}\` |`;
    const state = chinese
      ? "仓库候选，未发布"
      : "Repository candidate, not published";
    const published = chinese
      ? "已于 2026-12-15 发布"
      : "Published on 2026-12-15";
    const lines = readme.split(/\r?\n/).map((line) => line.trim());
    const candidateRows = lines.filter((line) => {
      const [versionCell, stateCell] = line.replace(/^\|/, "").split("|", 2);
      return (
        stateCell !== undefined &&
        versionCell.replace(/[`*_]/g, "").trim() === candidateVersion
      );
    });

    assert.deepEqual(candidateRows, [`${candidate} ${state} |`]);
    assert.ok(lines.includes(`| \`0.2.0-rc.4\` | ${published} |`));
  });

  test(`${filename} 顶部提供当前双语切换并清晰标注 release tag 快照`, () => {
    const readme = readFileSync(join(pkgRoot, filename), "utf8");
    const switcher = readme.match(/^<p align="center">[\s\S]*?<\/p>/)?.[0];

    assert.ok(switcher, "language switcher must precede the README body");
    for (const target of ["README.md", "README.zh.md"]) {
      assert.ok(
        switcher.includes(`href="./${target}"`),
        `missing direct bilingual link to ./${target}`,
      );
      assert.ok(
        switcher.includes(
          `href="https://github.com/KunoLu/sbtd-plugins/blob/dsh-sbtd-v0.2.0-rc.4/packages/dsh-sbtd/${target}"`,
        ),
        `missing release-tag-pinned snapshot link to ${target}`,
      );
    }
    assert.match(
      switcher,
      /Release snapshot at tag <code>dsh-sbtd-v0\.2\.0-rc\.4<\/code>|发布时快照（tag <code>dsh-sbtd-v0\.2\.0-rc\.4<\/code>/,
      "tag links must be explicitly labeled as the release-time snapshot",
    );
  });
}

test("双语 README 的二级与三级标题数量一致", () => {
  const english = readFileSync(join(pkgRoot, "README.md"), "utf8");
  const chinese = readFileSync(join(pkgRoot, "README.zh.md"), "utf8");

  for (const heading of [/^## /gm, /^### /gm]) {
    assert.equal(
      (english.match(heading) ?? []).length,
      (chinese.match(heading) ?? []).length,
      `heading count differs for ${heading}`,
    );
  }
});

test("包声明支持的宿主范围与发布文件清单", () => {
  const pkg = JSON.parse(readFileSync(join(pkgRoot, "package.json"), "utf8"));

  assert.equal(
    pkg.peerDependencies["@deepseek-ai/dsh"],
    ">=0.2.0-rc.2 <0.4.0-0",
  );
  // 0.2.1+ and 0.3.x hosts evaluate engines.dsh; it must carry the same range.
  assert.equal(pkg.engines.dsh, ">=0.2.0-rc.2 <0.4.0-0");
  assert.equal(pkg.devDependencies["@deepseek-ai/dsh"], "0.3.0-rc.2");
  assert.deepEqual(pkg.files, [
    "dist/",
    "cordis.patch.yml",
    "manuals/",
    "CHANGELOG.md",
    "CHANGELOG.zh.md",
  ]);
});

test(`${candidateVersion} 候选包可打包且标记为 dsh-plugin`, () => {
  const pkg = JSON.parse(readFileSync(join(pkgRoot, "package.json"), "utf8"));

  assert.equal(pkg.private, false);
  assert.equal(pkg.version, candidateVersion);
  assert.ok(pkg.keywords.includes("dsh-plugin"));
});

test("cordis patch name 使用已安装的 npm 包名", () => {
  const pkg = JSON.parse(readFileSync(join(pkgRoot, "package.json"), "utf8"));
  const patch = readFileSync(join(pkgRoot, "cordis.patch.yml"), "utf8");

  assert.equal(pkg.name, "@kunolu/dsh-sbtd");
  assert.equal(name, "dsh-sbtd");
  assert.match(patch, /^\s+- id:\s*sbtd\s*$/m);
  assert.match(patch, /^\s+name:\s*"?@kunolu\/dsh-sbtd"?\s*$/m);
  assert.doesNotMatch(patch, /^\s+name:\s*dsh-sbtd\s*$/m);
});
