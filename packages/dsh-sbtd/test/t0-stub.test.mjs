import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { apply, inject, name } from "../dist/index.js";
import { SBTD_SECTION_TEXT } from "../dist/section.js";

const pkgRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const releaseVersion = "0.2.0-rc.4";
const releaseDate = "2026-12-15";

function isCurrentReleasePublished(readme, version, date) {
  const rows = readme
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.startsWith("|") && line.endsWith("|"))
    .map((line) =>
      line
        .split("|")
        .slice(1, -1)
        .map((cell) => cell.replace(/[`*_]/g, "").trim()),
    )
    .filter((cells) => cells[0] === version);
  if (rows.length !== 1 || rows[0].length !== 2) return false;
  const state = rows[0][1];
  const preparationLabels =
    /\b(?:preparation|prepared|unpublished|unreleased)\b|\bnot(?: yet)? (?:published|released)\b|准备中|(?:尚)?未发布/i;
  if (preparationLabels.test(state)) return false;
  return state === `Published on ${date}` || state === `已于 ${date} 发布`;
}

test("发布状态校验：当前版本已发布态通过", () => {
  for (const state of [
    `Published on ${releaseDate}`,
    `已于 ${releaseDate} 发布`,
  ]) {
    assert.equal(
      isCurrentReleasePublished(
        `| ${releaseVersion} | ${state} |`,
        releaseVersion,
        releaseDate,
      ),
      true,
      state,
    );
  }
});

test("发布状态校验：当前版本残留准备态、缺日期或冲突状态被拒绝", () => {
  for (const state of [
    "Preparation",
    "Not yet published",
    "Preparation — not yet published",
    "准备中",
    "尚未发布",
    "准备中（尚未发布）",
    "Published",
    "已发布",
    "Published on 2026-12-14",
    "已于 2026-12-14 发布",
    `准备中；已于 ${releaseDate} 发布`,
    `Preparation; Published on ${releaseDate}`,
  ]) {
    assert.equal(
      isCurrentReleasePublished(
        `| ${releaseVersion} | ${state} |`,
        releaseVersion,
        releaseDate,
      ),
      false,
      state,
    );
  }
  assert.equal(
    isCurrentReleasePublished(
      "| 0.2.0-rc.3 | Published on 2026-11-18 |",
      releaseVersion,
      releaseDate,
    ),
    false,
  );
  assert.equal(
    isCurrentReleasePublished(
      `| ${releaseVersion} | Published on ${releaseDate} |\n| ${releaseVersion} | Preparation |`,
      releaseVersion,
      releaseDate,
    ),
    false,
  );
});

test("发布状态校验：旧版发布史不误伤", () => {
  for (const [published, historical] of [
    [`Published on ${releaseDate}`, "Published on 2026-11-18 (historical)"],
    [`已于 ${releaseDate} 发布`, "已于 2026-11-18 发布（历史）"],
  ]) {
    const current = `| ${releaseVersion} | ${published} |`;
    const history = `| 0.2.0-rc.3 | ${historical} |`;
    assert.equal(
      isCurrentReleasePublished(
        `${current}\n${history}`,
        releaseVersion,
        releaseDate,
      ),
      true,
    );
    assert.equal(
      isCurrentReleasePublished(
        `${history}\n${current}`,
        releaseVersion,
        releaseDate,
      ),
      true,
    );
    assert.equal(
      isCurrentReleasePublished(
        `${history}\n| ${releaseVersion} | Preparation — not yet published |`,
        releaseVersion,
        releaseDate,
      ),
      false,
    );
  }
});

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
  test(`${filename} 说明 0.2.0-rc.2 下限、0.3.0-rc.1 开发宿主与 @next 安装命令`, () => {
    const readme = readFileSync(join(pkgRoot, filename), "utf8");

    assert.match(readme, /@deepseek-ai\/dsh@0\.2\.0-rc\.2/);
    assert.match(readme, /@deepseek-ai\/dsh@0\.3\.0-rc\.1/);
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

  test(`${filename} 当前插件版本保持准确已发布态`, () => {
    const readme = readFileSync(join(pkgRoot, filename), "utf8");

    assert.equal(
      isCurrentReleasePublished(readme, releaseVersion, releaseDate),
      true,
    );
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
  // Development host pin upgraded to 0.3.0-rc.1.
  assert.equal(pkg.devDependencies["@deepseek-ai/dsh"], "0.3.0-rc.1");
  assert.deepEqual(pkg.files, [
    "dist/",
    "cordis.patch.yml",
    "manuals/",
    "CHANGELOG.md",
    "CHANGELOG.zh.md",
  ]);
});

test("0.2.0-rc.4 包可发布且标记为 dsh-plugin", () => {
  const pkg = JSON.parse(readFileSync(join(pkgRoot, "package.json"), "utf8"));

  assert.equal(pkg.private, false);
  assert.equal(pkg.version, "0.2.0-rc.4");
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
