import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { apply, inject, name } from "../dist/index.js";
import { SBTD_SECTION_TEXT } from "../dist/section.js";

const pkgRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const releaseVersion = "0.2.0-rc.5";
const npmVersionUrl = `https://www.npmjs.com/package/@kunolu/dsh-sbtd/v/${releaseVersion}`;
const prereleaseUrl = `https://github.com/KunoLu/sbtd-plugins/releases/tag/dsh-sbtd-v${releaseVersion}`;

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
  test(`${filename} 说明 0.2.0-rc.2 下限、0.3.0-rc.2 开发宿主与精确安装命令`, () => {
    const readme = readFileSync(join(pkgRoot, filename), "utf8");

    assert.match(readme, /@deepseek-ai\/dsh@0\.2\.0-rc\.2/);
    assert.match(readme, /@deepseek-ai\/dsh@0\.3\.0-rc\.2/);
    const installCommands =
      readme.match(/^dsh plugin --profile web add .+$/gm) ?? [];
    assert.deepEqual(installCommands, [
      `dsh plugin --profile web add @kunolu/dsh-sbtd@${releaseVersion}`,
    ]);
    assert.ok(readme.includes(">=0.2.0-rc.2 <0.4.0-0"));
    assert.doesNotMatch(
      readme,
      /\/absolute\/path\/to\/sbtd-plugins\/packages\/dsh-sbtd/,
    );
    assert.doesNotMatch(readme, /0\.1\.0-rc\.7|0\.1\.2-alpha/);
  });

  test(`${filename} 区分发布产物核验与历史发布`, () => {
    const readme = readFileSync(join(pkgRoot, filename), "utf8");
    const publishing = readme
      .split(/^## (?:Publishing an RC release|发布 RC 版本)$/m)[1]
      ?.split(/^## /m)[0];

    assert.ok(publishing, "missing RC release section");
    assert.ok(publishing.includes(`(${npmVersionUrl})`));
    assert.ok(publishing.includes(`(${prereleaseUrl})`));
    assert.match(publishing, /does not establish publication|不代表已发布/);
    assert.match(publishing, /^- `0\.2\.0-rc\.4`.*2026-12-15/m);
  });

  test(`${filename} 顶部提供当前双语切换与 rc.5 发布核验入口`, () => {
    const readme = readFileSync(join(pkgRoot, filename), "utf8");
    const switcher = readme.match(/^<p align="center">[\s\S]*?<\/p>/)?.[0];

    assert.ok(switcher, "language switcher must precede the README body");
    for (const target of ["README.md", "README.zh.md"]) {
      assert.ok(
        switcher.includes(`href="./${target}"`),
        `missing direct bilingual link to ./${target}`,
      );
    }
    assert.ok(switcher.includes(`href="${prereleaseUrl}"`));
    assert.doesNotMatch(switcher, /\/blob\/|dsh-sbtd-v0\.2\.0-rc\.4/);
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

test(`${releaseVersion} 可打包且标记为 dsh-plugin`, () => {
  const pkg = JSON.parse(readFileSync(join(pkgRoot, "package.json"), "utf8"));

  assert.equal(pkg.private, false);
  assert.equal(pkg.version, releaseVersion);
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
