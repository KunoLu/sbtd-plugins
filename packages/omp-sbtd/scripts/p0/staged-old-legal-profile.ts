// Fixed reviewed OLD legal corpus; never generated from a candidate being admitted.
// Source: c70e417f5a35226a7a3bc72283aec656bc51270802d162d81b007e35030bf29f old fixture.
// Closed paths/third-party bytes/legal originals remain fixed. Only documented
// first-party bodies and the two bounded display fields may vary at stage.
export interface StagedLegalAsset {
  readonly license: "Apache-2.0" | "MIT";
  readonly owner: string;
  readonly sha256?: string;
}

interface StagedLegalRepository {
  readonly url: string;
  readonly revision: string;
  readonly license: "Apache-2.0" | "MIT";
  readonly upstreamBaseTag?: string;
  readonly syncedAt?: string;
  readonly licenseFiles: readonly {
    readonly source: "LICENSE" | "LICENSE.md" | "NOTICE.md";
    readonly stablePath: string;
  }[];
}

interface StagedLegalSkill {
  readonly repository: string;
  readonly sourceSubpath: string;
  readonly stablePath: string;
  readonly treeSha256: string;
  readonly upstreamTreeSha256?: string;
  readonly overlayId?: string | null;
}

export interface StagedOldLegalProfile {
  readonly canonical: {
    readonly sourceId: string;
    readonly canonicalSourceUri: string;
    readonly transformVersion: string;
  };
  readonly assets: Readonly<Record<string, StagedLegalAsset>>;
  readonly overlayPaths: readonly string[];
  readonly ledger: {
    readonly schemaVersion: 1;
    readonly repositories: Readonly<Record<string, StagedLegalRepository>>;
    readonly skills: Readonly<Record<string, StagedLegalSkill>>;
  };
  readonly topNoticeParts: {
    readonly beforeRevision: string;
    readonly betweenRevisionAndStableSet: string;
    readonly afterStableSet: string;
  };
  readonly stableNotice: string;
  readonly projection: {
    readonly policyVersion: number;
    readonly counts: {
      readonly included: number;
      readonly omitted: number;
      readonly replaced: number;
    };
  };
}

let cachedProfile: StagedOldLegalProfile | undefined;

export function getStagedOldLegalProfile(): StagedOldLegalProfile {
  if (cachedProfile !== undefined) return cachedProfile;
  cachedProfile = {
    canonical: {
      sourceId: "sbtd-workflow-kit-upstream",
      canonicalSourceUri: "https://github.com/KunoLu/640-skills",
      transformVersion: "p0-v4",
    },
    assets: {
      "AGENTS.global.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "AGENTS.project-omp.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "AGENTS.project-root.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "catalog.json": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      LICENSE: {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
      },
      "onboard/runtime/assets/external-skills/stable/licenses/mattpocock-skills-LICENSE":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "0e7ac423bf2c6e223b7c5b156f8cf72da49d748e56a1641402c31f22ad07dbb5",
        },
      "onboard/runtime/assets/external-skills/stable/licenses/ponytail-LICENSE":
        {
          license: "MIT",
          owner: "ponytail",
          sha256:
            "fb1bc6909ac3ef82d5c22106e32ef682b0cff66788fa915fb9b53b15c9d2f3ab",
        },
      "onboard/runtime/assets/external-skills/stable/licenses/ui-ux-pro-max-skill-LICENSE":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "738f69dfa83db5c347c678fb9d90e560877059f0de93a327c39001bff92dc014",
        },
      "onboard/runtime/assets/external-skills/stable/MANIFEST.json": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/assets/external-skills/stable/skills/codebase-design/agents/openai.yaml":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "edebc9e4fcfe102114012575eaa9600b9b5fd08c311664f389c36e7bc717740f",
        },
      "onboard/runtime/assets/external-skills/stable/skills/codebase-design/DEEPENING.md":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "f3dd099ce99289bd213914d8ee3e2429b78309c3957ca4583f7659551b1d53c1",
        },
      "onboard/runtime/assets/external-skills/stable/skills/codebase-design/DESIGN-IT-TWICE.md":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "8e740bf98446dbd4dfdc132ac4346d9a7eedaf93de6a495889171cf7f99f16bd",
        },
      "onboard/runtime/assets/external-skills/stable/skills/codebase-design/SKILL.md":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "2c20617f87ec8af6a434859f381b2f061a69b530444e74eb39e78bb016a6d1e2",
        },
      "onboard/runtime/assets/external-skills/stable/skills/diagnosing-bugs/agents/openai.yaml":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "3e430dbe4334a87597488c060cb3dc3786bb00c9182877d6f5ec41f62490e90b",
        },
      "onboard/runtime/assets/external-skills/stable/skills/diagnosing-bugs/scripts/hitl-loop.template.sh":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "35103539fc36873eea36074769ad454f9379d6fc8b2dc0e26ce987fd3bfe5503",
        },
      "onboard/runtime/assets/external-skills/stable/skills/diagnosing-bugs/SKILL.md":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "77f3cf31bc99b2f49af943222526531fcc9fc41d047626d3640e875e85af3e84",
        },
      "onboard/runtime/assets/external-skills/stable/skills/domain-modeling/ADR-FORMAT.md":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "944c92aa790e8fbdc9199640b170979abb8a34ba8d0fe18c2a01a63bce140ca0",
        },
      "onboard/runtime/assets/external-skills/stable/skills/domain-modeling/agents/openai.yaml":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "f6bf2aa996c6e6f53fdd0708e18a0d16a56aed8322cca59fedbe3c0d2c75f06b",
        },
      "onboard/runtime/assets/external-skills/stable/skills/domain-modeling/CONTEXT-FORMAT.md":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "17ab16ce783e4d2801ee52fd9acdf550cbf44de65ae76797a93943bbedf22a13",
        },
      "onboard/runtime/assets/external-skills/stable/skills/domain-modeling/SKILL.md":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "327a2b50620e2fd70abc6893cd6965e76b20f8d0adb0dc2c8d5eb3845efb643e",
        },
      "onboard/runtime/assets/external-skills/stable/skills/grill-me/agents/openai.yaml":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "c061e39c3e0f9d865fb1b97556d485704af2a8a58f4b8221a8917a5c2074a32b",
        },
      "onboard/runtime/assets/external-skills/stable/skills/grill-me/SKILL.md":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "caaf8b8de1684f96e26b28f3c29189db5c89cce4b73e1c93d86164f66ef88637",
        },
      "onboard/runtime/assets/external-skills/stable/skills/grill-with-docs/agents/openai.yaml":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "94cd0ab161fb468a836349f5ed482ba58ce8e709a05c57ce533d739dbd35cca9",
        },
      "onboard/runtime/assets/external-skills/stable/skills/grill-with-docs/SKILL.md":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "7de372c13488f1ee96cc11cd8907b56b6809cc93eef776eeddd37de6b6cbe3fe",
        },
      "onboard/runtime/assets/external-skills/stable/skills/grilling/agents/openai.yaml":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "1411d7df7d99b7e621a1ff8283c8133cc2464be63d064e52d8ce169c6800ee9b",
        },
      "onboard/runtime/assets/external-skills/stable/skills/grilling/SKILL.md":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "10ff989e7498b23b5acb49d5048f11dcd906757d2f79c5cdf8a00001381296f2",
        },
      "onboard/runtime/assets/external-skills/stable/skills/handoff/agents/openai.yaml":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "5c479fd562c691851690e8b18c8501045bef0943c10743d636b2fae26add1d28",
        },
      "onboard/runtime/assets/external-skills/stable/skills/handoff/SKILL.md": {
        license: "MIT",
        owner: "mattpocock-skills",
        sha256:
          "7c62de979fdc7ac32fb5ddb2146156c917f80ee070d30fadc9d40343c4b6ed25",
      },
      "onboard/runtime/assets/external-skills/stable/skills/ponytail-audit/SKILL.md":
        {
          license: "MIT",
          owner: "ponytail",
          sha256:
            "5560b8e383dbe2ddfddc873a1e2bf2e586e23e0cd7d995537482b2315331f6d1",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ponytail-debt/SKILL.md":
        {
          license: "MIT",
          owner: "ponytail",
          sha256:
            "c84fba75f0ca12bfe83f9a78ea02fd125c5dd3f1fbb18124105a489937f284e6",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ponytail-review/SKILL.md":
        {
          license: "MIT",
          owner: "ponytail",
          sha256:
            "40df33b58fc6ef889b93585733feb9566b76e9586efa7f376785c1e995197ac0",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ponytail/SKILL.md":
        {
          license: "MIT",
          owner: "ponytail",
          sha256:
            "1316a2f3f95741d2300b116fe0c2d81ce4a9568656ed0a62643f54aaf09957f2",
        },
      "onboard/runtime/assets/external-skills/stable/skills/tdd/agents/openai.yaml":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "ea6f01cf1b8c06a4b0f5b649d74b1b8ce8685e72af1b38d70d877693e092af0b",
        },
      "onboard/runtime/assets/external-skills/stable/skills/tdd/mocking.md": {
        license: "MIT",
        owner: "mattpocock-skills",
        sha256:
          "3ceb807fdf4a47d6a93d4d9a891e5ba6d362a6247bd08adc451feebfc17361ef",
      },
      "onboard/runtime/assets/external-skills/stable/skills/tdd/SKILL.md": {
        license: "MIT",
        owner: "mattpocock-skills",
        sha256:
          "cb01f66bebfaa25fa1f88e6b7e769cd9fd9f35b1120b8563749820738814c927",
      },
      "onboard/runtime/assets/external-skills/stable/skills/tdd/tests.md": {
        license: "MIT",
        owner: "mattpocock-skills",
        sha256:
          "859f9e592c188fda4fc7277dd180e4ce9c7a2e13f6efe1f6f29eccc9d28c106a",
      },
      "onboard/runtime/assets/external-skills/stable/skills/to-spec/agents/openai.yaml":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "1c5b4d1e3d8e52287ef19cc2742fdbbfae1914ac75d33af3e4c8174f08cc55bb",
        },
      "onboard/runtime/assets/external-skills/stable/skills/to-spec/SKILL.md": {
        license: "MIT",
        owner: "mattpocock-skills",
        sha256:
          "43ad9cf318e5e7d3d1fa360253a37021796dc87a0c2e595ad262661a10f85088",
      },
      "onboard/runtime/assets/external-skills/stable/skills/to-tickets/agents/openai.yaml":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "21bc6215fffcd7614e9f772bb1760e87cc5fc7dcc707e7d282bc9414267a6090",
        },
      "onboard/runtime/assets/external-skills/stable/skills/to-tickets/SKILL.md":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "5c9fba69845c2519b9b35b9af42ae5142c21f8ca15ac2123dc2722002c8058ae",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/app-interface.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "331e7cf2c0b222d80c566c5f255c63cb339f65bfd02e471a720f28e4864a9f08",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/catalog-summary.json":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "a257ccd1f85ff5e59f566a069d4c8ba91c90db3f88fc6bc7323a1cb4e9e37421",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/charts.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "4115cf1120680f2cedef0676cb648f30c7ef4699e2a947535d4113e71ed3b12a",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/colors.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "8162429222bce22df62b564085946a30d07cc9722c58d0a3a494bd0d1d00841c",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/data-provenance.json":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "e82fb33ed49375a300e93d9c11ccd1c1493c999e84ee7ee295e527634786e2e0",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/google-font-licenses.json":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "35688523f2955795caa1a47c53b83099e60c1708461476f9cc3a050cf3b0148a",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/google-fonts.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "1c8c3b2ea1faf6a1012da463756def8b3889db33f2226f0343bb4daa80307d03",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/icons.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "50816c6012030178195a16ee481ebf58b47bd985d70e8ec58886cc83f6eddafc",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/landing.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "9a2edd3bb676c2a58f00ade7a062e285222d4297bfd847c8d5b056f0dbbf52d0",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/motion.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "381affe8df8ea1f66fbbda2598827f9f54299107bbe6a1b4e9b68f6b62091ceb",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/phosphor-icons-upstream.json":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "2399325233b277b5c97a80e6a5e8941154f5d057beee4e7613db87c87d700236",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/products.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "42473f75e8dde5987bdf89ce55d8c168091b80a356cae691dd60247d80720b70",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/react-performance.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "3d925802539abac5afeb63ae8aa1960b7229ad271b3a47caed40ab2d97ad0734",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/angular.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "704be83f2bad30c7e6de01afb113ffa01e0c458762f48b7102f31ba2367b5553",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/astro.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "2c2f55fadaafc05e04cc321c8194a1a28b656e6757fe2ba316f41b16428299c6",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/avalonia.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "442fca14675a020683473e7e49f08abb27b9df0765c80efe54aef61f1a4ac258",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/flutter.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "64dba0ac17349f28bce517a0f5f48c54d9ed2e487ec0c0258303463b382f41a0",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/html-tailwind.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "d05a581d20af57b8ca0104a6d31d90a07c437d500662a96c3029fc2f9a4678ee",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/javafx.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "2e819b8d5abdd23ad4dae0991650fdb57af497aabd68b37463aa9c442944c869",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/jetpack-compose.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "699de218b286948eaec7d15767b6e1350ee299167e49bf476d82e3ff58724e0a",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/laravel.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "854ea4daa5fc61292d22235ad33b49ba3fe22423c3de8d3cb03758ffed3b59f9",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/nextjs.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "ecd2c27b2ea0127d203ae726060efcdd7335b5e83f96b99e4f3befbbfeebd5a4",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/nuxt-ui.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "c36ee8470926b4a0748d241363c71664c9969c2edbc62f7f72de0db73880fac6",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/nuxtjs.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "3d9b54ed2d151bd9c86e9e5609b8a6f88a00c4c52fa601a30af96c49b2c4d176",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/react-native.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "ba31dd9c0c04da6bc02a74448bf121f9c0728ae5ba3b4d47b487778b0a1135b5",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/react.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "2d2b9c198e875106a30f7ee68341a9ee0033cad60a7e130cf23152783e08aeda",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/shadcn.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "e56cfde5b74907836ac3582a4779d5b7f3d206a702ab81b8669a1b668c3eeb51",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/svelte.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "f6e379ba802941ba26b01d4ffbe3cd39120f2587659a1d93851c707f66bc13db",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/swiftui.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "bdd9231ff3ad658f4e7c063e1eb49df2fd09ac8d90631a86df899b39833b9623",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/threejs.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "97542e0ba34915a0ff7578be20e1619495df47c95c8c1c39b83e3785e1de771f",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/uno.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "a0474363e4225b5367214d5675fd3e075f137026f9500f0d04357882ef4f6d48",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/uwp.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "c409f08c1fbba1f1029f1acaa554e7b4471cc85517a5751c9f2e62465badcd5c",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/vue.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "b655f1ebb9dff2652d15981f31b1784c8a6d4759efd2815a14f3088257569f95",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/winui.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "e676dc1c13ee6c205c40b0746f1335150a346c7a49a0616d2545bc3d2c930c85",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/wpf.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "9781a9950b20333637b30a02e498b7efca21b618a3eeb8665836f3ac6e974da7",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/styles.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "a93a4d9d7025856575d7b7583bda020be9043013432c5af7c58af9dbdfb206b7",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/typography.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "321fc446e89024488ebae96dda93efc4d2307bd8bddb240857ad51364f6782c8",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/ui-reasoning.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "f0774dd741cecdad5eec842034bd6d5e9ea50e9f220a1910069748daa0bb8e9a",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/ux-guidelines.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "ff81ec613f70ba9fc3fcce52dbe4ae35d44b2079dbe6dc066d2d6e38c28facd5",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/references/pro-rules.md":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "d28442d61c310b49c054a4ea736f89fb3008beebdbbc38c4b3a540b8f7fadf23",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/references/quick-reference.md":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "0609bc7c89dacb40472465d8fc14257b56b2c43439660fc8d6fa3b8c022e1876",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/core.py":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "e544826963efefce3c59b65e18d83d92a5baf571f05458025bf1fa9021eced42",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/design_system.py":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "6a94743c3362c9c7e6d1450b94f4014d9ea752e7b4e151f6f0bdb217e0544bf7",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/reasoning_contract.py":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "b8bac1af82aa280d3e06f00aabaeac4337e632996b07fed874e2b6ee6e9c5913",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/search.py":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "d54e648fe0ec2932cac66684220cc17be4bd4b4eba1d23d3195d509d398db374",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/fixtures/catalogs/google-api.json":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "22d8dc81a7d6827b7e8b64b53e7d184210fb9759e8e294e0d5133c81cc460176",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/fixtures/catalogs/google-catalog.json":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "c608ad5c4084ebc50a4bbbfb69ea2456c01fd5519c457e18410fffd250ae948f",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/fixtures/catalogs/google-existing.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "4e0761b839dc6b2187a370e82eddc0aed8a7ff10c09e28dd814bb3656dac595b",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/fixtures/catalogs/google-metadata.json":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "30bffc29ae348416a2de2f9c6c418e768e4578f136b0f4bac5d2f70124f2e9ba",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/fixtures/catalogs/google-overrides.json":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "6243a48a4619986768c4628e2d0c98ff195beba71ba9be5df8f0c52fc6d90c0b",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/fixtures/catalogs/icons-curated.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "68362c9a700c13b96f000784a0198c1c7e117a7088a01c85744e44233038fe9d",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/fixtures/catalogs/phosphor-core.json":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "ae4d0bb076240824e1b643c2270d1f8cc0952a69502ec1e622b7dedd85b930bb",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/fixtures/catalogs/phosphor-package.json":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "500588c757d6de03e3d7e69b27a8b8b1f88ccf6bb0333e4c1e9b0d6a4f112475",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/fixtures/catalogs/phosphor-react-exports.json":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "d79f2ee0afdbc2f87776733e145df3538a16a25d7c2fba0056bb48295dad0ded",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/fixtures/catalogs/phosphor-react-package.json":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "1c57a1d76bcc0cdd3632d4c18b9c0e79576b4591df39831c9607e5d0eb4f2cec",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/fixtures/relevance-baseline.json":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "38398452985116e74e31bd6bccca0f4decd1bbfe4eebc1ac99f7a1836baaf77f",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/fixtures/relevance-cases.json":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "e77d36eebbf6ddc2860946a02cdb659351da6c09f2688f1ed30939a418099646",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/fixtures/relevance-thresholds.json":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "9d738e11c6b82fecc8d0946e7b38515518ded5ed3294a7eb19a021c4edb5b57d",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/test_catalog_refresh.py":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "3e2ca5d12702318f641ae62d0c14f22a3bcc84d84e79b863c0e947d475604adb",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/test_catalog_summary_line_endings.py":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "fa6ff09f0ec2c99013588c77397f5082dddebe8f467e94c5f8378ec9595f4989",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/test_core_data_quality.py":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "3ffc6b4905c9ea26d7ac4527ab154d153584231aee71b2ae4bd017977fa09cc5",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/test_core.py":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "3527fe2f4b852f69f07c17ddc0d615d9a6e025c924e45a33985579a94a8d2118",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/test_data_contracts.py":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "0360d6e10080c0bca214f2b0bbad582ba50702a542ce21013351aca54938df3a",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/test_design_system_mode.py":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "517ba1ba6195c94811126d1162139c51aff77fc68c3e320c7bb6c1e89e76bc9b",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/test_design_system_stack.py":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "83d09ffe8cfbf7b265f362129f061dfe8e5e167ce5db43adaead197cabc9ca38",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/test_native_desktop_stack_freshness.py":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "904f90bc6d364763673fa6067d98a4227d535760fa8b6d26abe22208176997ca",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/test_relevance_evaluator.py":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "2fe56a4d6fe5fff15ff592274b0eeaba925146cefea6c0fa29d8f1b77c9aca1f",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/test_skill_script_paths.py":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "7cec24b94be771bc60bc84f8993e614bb16d4047930e1dd3d3bed91628311d44",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/test_style_taxonomy.py":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "cd14d0092e8a454d213aa104b53e4e70ba698491fa00fde9fdec5ca8a3d70011",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/test_text_layout_resilience.py":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "b51d32ee8a15505b87cb81957fb2d1b385e041e8beb4463c311d236bfd29ebd4",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/test_web_stack_freshness.py":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "becc5fa40e7516613d4e9930f226aa483e3796090c17cb16542c93d1927e680d",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/validate_data.py":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "a599aa256049cf30954d1f164721b99e453eb7e4cb8241bcab2d5573e6cf58b8",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/SKILL.md":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "ea087c341bfb5b23195c7302027268ede86da802554c18a5c4896a6017b439f9",
        },
      "onboard/runtime/assets/external-skills/stable/skills/writing-for-agents/agents/openai.yaml":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "eacb24b2a618cfb81dacb0416f4fdd75ddf3a8060f8ddb99aae1b1e301907e4b",
        },
      "onboard/runtime/assets/external-skills/stable/skills/writing-for-agents/SKILL-MECHANICS.md":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "c768e6307c7c10728c401c213f2c4ba71c542127eeb7ad2956aabd15a0fa0059",
        },
      "onboard/runtime/assets/external-skills/stable/skills/writing-for-agents/SKILL.md":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "551adca942227b44192edba88acd4e8db911f0121ce58ad16944ccf6a896a74a",
        },
      "onboard/runtime/assets/external-skills/stable/THIRD_PARTY_NOTICES.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/assets/graft-build-policy.json": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/assets/graft-hook-entry.mjs": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/assets/graft-instructions.txt": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/assets/migration-legacy-ownership.json": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/assets/migration-local-ignore.txt": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/assets/migration-paused-agents.txt": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/assets/routing-approval.pub": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/assets/runtime-lineage.json": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/assets/runtime-lineage.pub": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/catalog.json": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/catalog.schema.json": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/examples/catalog.minimal.json": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/LICENSE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
      },
      "onboard/runtime/NOTICE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "8eba762aba6bfaea156420944c443c487ed36ea2471099f42dd834121f9545e4",
      },
      "onboard/runtime/onboard-contracts.schema.json": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/requirements.txt": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/graft_runtime.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/onboard_arguments.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/onboard_contracts.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/onboard.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_backup_retention.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_cleanup_legacy.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_cleanup_targets.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_cleanup_upgrade.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_codex_wiring.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_graft_deployment.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_graft_entry.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_handoff.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_identity.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_migration_files.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_migration_legacy.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_migration_plan.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_migration_verify.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_migration.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_omp_sources.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_omp_wiring.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_probe_links.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_project.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_reconciliation.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_recovery.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_task_document.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_task_routing.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_task_state.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_trellis_uninstall.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_upgrade_cli.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_upgrade_hosts.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_upgrade_inventory.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_upgrade_paths.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_upgrade.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/project/gitignore.template": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/book-ddd-distilled-modeling/LICENSE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
      },
      "onboard/runtime/templates/skills/book-ddd-distilled-modeling/NOTICE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "8eba762aba6bfaea156420944c443c487ed36ea2471099f42dd834121f9545e4",
      },
      "onboard/runtime/templates/skills/book-ddd-distilled-modeling/SKILL.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/book-ddia-data-design/LICENSE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
      },
      "onboard/runtime/templates/skills/book-ddia-data-design/NOTICE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "8eba762aba6bfaea156420944c443c487ed36ea2471099f42dd834121f9545e4",
      },
      "onboard/runtime/templates/skills/book-ddia-data-design/SKILL.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/book-legacy-change-safety/LICENSE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
      },
      "onboard/runtime/templates/skills/book-legacy-change-safety/NOTICE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "8eba762aba6bfaea156420944c443c487ed36ea2471099f42dd834121f9545e4",
      },
      "onboard/runtime/templates/skills/book-legacy-change-safety/SKILL.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/book-refactoring-pass/LICENSE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
      },
      "onboard/runtime/templates/skills/book-refactoring-pass/NOTICE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "8eba762aba6bfaea156420944c443c487ed36ea2471099f42dd834121f9545e4",
      },
      "onboard/runtime/templates/skills/book-refactoring-pass/SKILL.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/book-release-readiness/LICENSE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
      },
      "onboard/runtime/templates/skills/book-release-readiness/NOTICE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "8eba762aba6bfaea156420944c443c487ed36ea2471099f42dd834121f9545e4",
      },
      "onboard/runtime/templates/skills/book-release-readiness/SKILL.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/gherkin-bdd/LICENSE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
      },
      "onboard/runtime/templates/skills/gherkin-bdd/NOTICE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "8eba762aba6bfaea156420944c443c487ed36ea2471099f42dd834121f9545e4",
      },
      "onboard/runtime/templates/skills/gherkin-bdd/SKILL.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/knowledge-base-integration/LICENSE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
      },
      "onboard/runtime/templates/skills/knowledge-base-integration/NOTICE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "8eba762aba6bfaea156420944c443c487ed36ea2471099f42dd834121f9545e4",
      },
      "onboard/runtime/templates/skills/knowledge-base-integration/references/artifact-manifest.schema.json":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/knowledge-base-integration/references/deployment-manifest.example.yaml":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/knowledge-base-integration/references/deployment-manifest.schema.json":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/knowledge-base-integration/references/evidence-decision.schema.json":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/knowledge-base-integration/references/metrics.schema.json":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/knowledge-base-integration/references/product.example.yaml":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/knowledge-base-integration/references/product.schema.json":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/knowledge-base-integration/references/revision-set.schema.json":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/knowledge-base-integration/references/runner-job.schema.json":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/knowledge-base-integration/references/runner-result.schema.json":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/knowledge-base-integration/references/runtime-contract.md":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/knowledge-base-integration/references/workspace.local.example.yaml":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/knowledge-base-integration/references/workspace.schema.json":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/knowledge-base-integration/requirements.txt":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/knowledge-base-integration/scripts/knowledge_base_p1.py":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/knowledge-base-integration/SKILL.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/lessons-record/LICENSE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
      },
      "onboard/runtime/templates/skills/lessons-record/NOTICE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "8eba762aba6bfaea156420944c443c487ed36ea2471099f42dd834121f9545e4",
      },
      "onboard/runtime/templates/skills/lessons-record/references/identity-migration.md":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/lessons-record/SKILL.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/maestro-mobile-e2e/LICENSE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
      },
      "onboard/runtime/templates/skills/maestro-mobile-e2e/NOTICE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "8eba762aba6bfaea156420944c443c487ed36ea2471099f42dd834121f9545e4",
      },
      "onboard/runtime/templates/skills/maestro-mobile-e2e/references/ios-real-device-setup.md":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/maestro-mobile-e2e/references/lessons-index.md":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/maestro-mobile-e2e/SKILL.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/project-validation/LICENSE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
      },
      "onboard/runtime/templates/skills/project-validation/NOTICE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "8eba762aba6bfaea156420944c443c487ed36ea2471099f42dd834121f9545e4",
      },
      "onboard/runtime/templates/skills/project-validation/references/run-summary.zh-CN.md.template":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/project-validation/references/validation-evidence-contract.md":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/project-validation/references/validation-evidence.schema.json":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/project-validation/references/validation-evidence.v2.schema.json":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/project-validation/requirements.txt": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/project-validation/scripts/validate_validation_evidence.py":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/project-validation/SKILL.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/sbtd-task/LICENSE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
      },
      "onboard/runtime/templates/skills/sbtd-task/NOTICE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "8eba762aba6bfaea156420944c443c487ed36ea2471099f42dd834121f9545e4",
      },
      "onboard/runtime/templates/skills/sbtd-task/references/handoff.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/sbtd-task/references/methods.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/sbtd-task/references/presentation.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/sbtd-task/references/state.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/sbtd-task/references/strict.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/sbtd-task/references/task-data.schema.json":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/sbtd-task/references/tooling.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/sbtd-task/SKILL.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/seo-geo/LICENSE": {
        license: "Apache-2.0",
        owner:
          "ReScienceLab/opc-skills@ab75cf514281af371962c3a8449cb2a3761fd2b9",
        sha256:
          "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
      },
      "onboard/runtime/templates/skills/seo-geo/NOTICE": {
        license: "Apache-2.0",
        owner:
          "ReScienceLab/opc-skills@ab75cf514281af371962c3a8449cb2a3761fd2b9",
        sha256:
          "be9cb9e085b8ca791638a4ee50d9f72876ebdd4a570df4439b30c4fa1d4562a2",
      },
      "onboard/runtime/templates/skills/seo-geo/references/geo-research.md": {
        license: "Apache-2.0",
        owner:
          "ReScienceLab/opc-skills@ab75cf514281af371962c3a8449cb2a3761fd2b9",
        sha256:
          "901516a3b7964aee88297e0f52e517abef6111150ba781d27e5e9e76c08be1c8",
      },
      "onboard/runtime/templates/skills/seo-geo/references/google-docs-summary.md":
        {
          license: "Apache-2.0",
          owner:
            "ReScienceLab/opc-skills@ab75cf514281af371962c3a8449cb2a3761fd2b9",
          sha256:
            "214544d0b4891c1f3613727b73da23be2361d83214190b7455a058dd0c784638",
        },
      "onboard/runtime/templates/skills/seo-geo/references/platform-algorithms.md":
        {
          license: "Apache-2.0",
          owner:
            "ReScienceLab/opc-skills@ab75cf514281af371962c3a8449cb2a3761fd2b9",
          sha256:
            "ad2f55b54e74be411f207f2662626beea0f8770c9e92fd3f1c5d14fee3faacb6",
        },
      "onboard/runtime/templates/skills/seo-geo/references/schema-templates.md":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/seo-geo/references/seo-checklist.md": {
        license: "Apache-2.0",
        owner:
          "ReScienceLab/opc-skills@ab75cf514281af371962c3a8449cb2a3761fd2b9",
        sha256:
          "36e83bdccdaf831dd7a3fe9587b83f03f32444faa2e2b93ef75f0dda290c19cb",
      },
      "onboard/runtime/templates/skills/seo-geo/references/tools-and-apis.md": {
        license: "Apache-2.0",
        owner:
          "ReScienceLab/opc-skills@ab75cf514281af371962c3a8449cb2a3761fd2b9",
        sha256:
          "a9519882c35519e28b7668436e7cbf291185ab57a0169468d19d261bb49867ff",
      },
      "onboard/runtime/templates/skills/seo-geo/scripts/autocomplete_ideas.py":
        {
          license: "Apache-2.0",
          owner:
            "ReScienceLab/opc-skills@ab75cf514281af371962c3a8449cb2a3761fd2b9",
          sha256:
            "7d2ea86f48f39b7ef8d67f2128564d66583120d09d47cdc95613fe8e0d3a5b02",
        },
      "onboard/runtime/templates/skills/seo-geo/scripts/backlinks.py": {
        license: "Apache-2.0",
        owner:
          "ReScienceLab/opc-skills@ab75cf514281af371962c3a8449cb2a3761fd2b9",
        sha256:
          "d2163c09008166531680ebe2c1bf5fd799ecc654e6e2887a56c6a4f83650631a",
      },
      "onboard/runtime/templates/skills/seo-geo/scripts/competitor_gap.py": {
        license: "Apache-2.0",
        owner:
          "ReScienceLab/opc-skills@ab75cf514281af371962c3a8449cb2a3761fd2b9",
        sha256:
          "76a9783fbecd7ddd8792f3af7dcec51e3e8d27318171d7a852ea99f53453047d",
      },
      "onboard/runtime/templates/skills/seo-geo/scripts/credential.py": {
        license: "Apache-2.0",
        owner:
          "ReScienceLab/opc-skills@ab75cf514281af371962c3a8449cb2a3761fd2b9",
        sha256:
          "81a0c5ee938b71e412564c88da030cc42c4f8ef283a0ab02beaf09f31733436b",
      },
      "onboard/runtime/templates/skills/seo-geo/scripts/dataforseo_api.py": {
        license: "Apache-2.0",
        owner:
          "ReScienceLab/opc-skills@ab75cf514281af371962c3a8449cb2a3761fd2b9",
        sha256:
          "8e5918619cdee675527dae9384de26ba2242a54d31016c6867fff2fcb0acc9ef",
      },
      "onboard/runtime/templates/skills/seo-geo/scripts/domain_overview.py": {
        license: "Apache-2.0",
        owner:
          "ReScienceLab/opc-skills@ab75cf514281af371962c3a8449cb2a3761fd2b9",
        sha256:
          "4d167381a6e2111de636858d7fefe7054fcf69e70b5bc699d095566c8b825874",
      },
      "onboard/runtime/templates/skills/seo-geo/scripts/keyword_research.py": {
        license: "Apache-2.0",
        owner:
          "ReScienceLab/opc-skills@ab75cf514281af371962c3a8449cb2a3761fd2b9",
        sha256:
          "b498b35a2103ce797e945d9ff6287c056e5c6bc5bfc6cac6abba9d5c2e9b291a",
      },
      "onboard/runtime/templates/skills/seo-geo/scripts/related_keywords.py": {
        license: "Apache-2.0",
        owner:
          "ReScienceLab/opc-skills@ab75cf514281af371962c3a8449cb2a3761fd2b9",
        sha256:
          "9f6171d36c739f1929ef0e0e06029ab95e36dd66519f048443d8a97e78ef2a21",
      },
      "onboard/runtime/templates/skills/seo-geo/scripts/seo_audit.py": {
        license: "Apache-2.0",
        owner:
          "ReScienceLab/opc-skills@ab75cf514281af371962c3a8449cb2a3761fd2b9",
        sha256:
          "fa61627048a995f309bff42a1ef507ba4b52fc050ca5446cce3817151e0a2700",
      },
      "onboard/runtime/templates/skills/seo-geo/scripts/serp_analysis.py": {
        license: "Apache-2.0",
        owner:
          "ReScienceLab/opc-skills@ab75cf514281af371962c3a8449cb2a3761fd2b9",
        sha256:
          "2d2459a9027be63d988f420373ad312181178b230ab079dc407764581904acda",
      },
      "onboard/runtime/templates/skills/seo-geo/SKILL.md": {
        license: "Apache-2.0",
        owner:
          "ReScienceLab/opc-skills@ab75cf514281af371962c3a8449cb2a3761fd2b9",
        sha256:
          "9f18b511397b5b39d2ed774c4af9a481f675d593ef84d0a6baf8077da2ecfe3c",
      },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/agents/openai.yaml":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/assets/templates/auth-fixture.ts.template":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/assets/templates/github-actions-e2e.yml.template":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/assets/templates/package-scripts.json.template":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/assets/templates/page-object.ts.template":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/assets/templates/page-spec.ts.template":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/assets/templates/playwright.config.ts.template":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/assets/templates/summary.zh-CN.md.template":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/gitignore.template":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/LICENSE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
      },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/NOTICE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "8eba762aba6bfaea156420944c443c487ed36ea2471099f42dd834121f9545e4",
      },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/README.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/README.zh-CN.md":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/references/coverage-rubric.md":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/references/output-contract.md":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/scripts/analyze_failures.py":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/scripts/audit_selectors.py":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/scripts/check_coverage.py":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/scripts/generate_manifest.py":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/SKILL.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/upgrade.schema.json": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "THIRD_PARTY_NOTICES.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "third-party/sbtd-workflow-onboard/LICENSE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
      },
      "third-party/sbtd-workflow-onboard/NOTICE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "8eba762aba6bfaea156420944c443c487ed36ea2471099f42dd834121f9545e4",
      },
    },
    overlayPaths: [
      "AGENTS.global.md",
      "AGENTS.project-root.md",
      "onboard/runtime/catalog.json",
      "onboard/runtime/catalog.schema.json",
      "onboard/runtime/templates/project/gitignore.template",
      "onboard/runtime/templates/skills/gherkin-bdd/SKILL.md",
      "onboard/runtime/templates/skills/sbtd-task/references/presentation.md",
      "onboard/runtime/templates/skills/seo-geo/references/schema-templates.md",
      "onboard/runtime/templates/skills/web-ui-autotest-generator/README.md",
      "onboard/runtime/templates/skills/web-ui-autotest-generator/README.zh-CN.md",
    ],
    ledger: {
      schemaVersion: 1,
      repositories: {
        "mattpocock-skills": {
          url: "https://github.com/mattpocock/skills.git",
          revision: "3cca18b368ae95cdbdebbff572ccafa662551015",
          license: "MIT",
          licenseFiles: [
            {
              source: "LICENSE",
              stablePath: "licenses/mattpocock-skills-LICENSE",
            },
          ],
        },
        "ui-ux-pro-max-skill": {
          url: "https://github.com/nextlevelbuilder/ui-ux-pro-max-skill.git",
          revision: "7f69fed6a2717900085f1bc3b263721f8ba025e2",
          license: "MIT",
          licenseFiles: [
            {
              source: "LICENSE",
              stablePath: "licenses/ui-ux-pro-max-skill-LICENSE",
            },
          ],
        },
        ponytail: {
          url: "https://github.com/DietrichGebert/ponytail.git",
          revision: "356918eba965ee1eac64bd3a7f0dd02108350de5",
          license: "MIT",
          licenseFiles: [
            {
              source: "LICENSE",
              stablePath: "licenses/ponytail-LICENSE",
            },
          ],
        },
      },
      skills: {
        "diagnosing-bugs": {
          repository: "mattpocock-skills",
          sourceSubpath: "skills/engineering/diagnosing-bugs",
          stablePath: "skills/diagnosing-bugs",
          treeSha256:
            "8b7b1621013eb3ab3c689e477321b372bf411037c46fa417987d05e3e28f0416",
        },
        tdd: {
          repository: "mattpocock-skills",
          sourceSubpath: "skills/engineering/tdd",
          stablePath: "skills/tdd",
          treeSha256:
            "eef2fe20ae9372fea0a6bb083c65582e6c41089e0897e28274c49f05ccc97dd2",
        },
        "grill-me": {
          repository: "mattpocock-skills",
          sourceSubpath: "skills/productivity/grill-me",
          stablePath: "skills/grill-me",
          treeSha256:
            "1d7b1f48eb68647a94058d75d80902c351adb013a93bdb98c1218fffb2896bc3",
        },
        "grill-with-docs": {
          repository: "mattpocock-skills",
          sourceSubpath: "skills/engineering/grill-with-docs",
          stablePath: "skills/grill-with-docs",
          treeSha256:
            "04ba6a6139df57e6a011eb79311212fa5f3dc47ec6177845d1defea19c68bb60",
        },
        grilling: {
          repository: "mattpocock-skills",
          sourceSubpath: "skills/productivity/grilling",
          stablePath: "skills/grilling",
          treeSha256:
            "b0af4cb93507011cab704853dc540ae142dec2a1256d374a38f4f196a04f7b50",
        },
        "domain-modeling": {
          repository: "mattpocock-skills",
          sourceSubpath: "skills/engineering/domain-modeling",
          stablePath: "skills/domain-modeling",
          treeSha256:
            "731ecd11825453ec3d813ac26e7a082bb458bc332781c6dba18d7004468139d7",
        },
        "codebase-design": {
          repository: "mattpocock-skills",
          sourceSubpath: "skills/engineering/codebase-design",
          stablePath: "skills/codebase-design",
          treeSha256:
            "7767d3c4ca04b8ce94ec28d25ca4632eeac39be9df0ff5bfbfbe1dbb7a3cabdb",
        },
        handoff: {
          repository: "mattpocock-skills",
          sourceSubpath: "skills/productivity/handoff",
          stablePath: "skills/handoff",
          treeSha256:
            "c8646a846de8896217189af07caee05204df6aa15601dcf4a4edb791043f20e2",
        },
        "writing-for-agents": {
          repository: "mattpocock-skills",
          sourceSubpath: "skills/productivity/writing-for-agents",
          stablePath: "skills/writing-for-agents",
          treeSha256:
            "4ea87a30fea2e91ac4a24fb3f0aa2a2ba3bc5273634fb573cfdb254781f34713",
        },
        "to-spec": {
          repository: "mattpocock-skills",
          sourceSubpath: "skills/engineering/to-spec",
          stablePath: "skills/to-spec",
          treeSha256:
            "b913e4b0bdffff43ea38fc6874d238663039eb8ab73755fc300a541df877d1a9",
        },
        "to-tickets": {
          repository: "mattpocock-skills",
          sourceSubpath: "skills/engineering/to-tickets",
          stablePath: "skills/to-tickets",
          treeSha256:
            "7d82d3f4b50f4f57bafc8e361cdf6b06fde6f3b940bbd13199a184e98f0d34c4",
        },
        "ui-ux-pro-max": {
          repository: "ui-ux-pro-max-skill",
          sourceSubpath: ".claude/skills/ui-ux-pro-max",
          stablePath: "skills/ui-ux-pro-max",
          treeSha256:
            "93f67a282405730a1e225e8dc3c772950c25eef3e467e3d2fc2eb42da6165486",
        },
        ponytail: {
          repository: "ponytail",
          sourceSubpath: "skills/ponytail",
          stablePath: "skills/ponytail",
          treeSha256:
            "1f70d9e01f5e924aa2328546e32c349df1842ff9ed0979445a31000151c6e5c5",
        },
        "ponytail-review": {
          repository: "ponytail",
          sourceSubpath: "skills/ponytail-review",
          stablePath: "skills/ponytail-review",
          treeSha256:
            "ff27a5ed24b6b4cf3959eb98fdba17e936861e76e81d1d3054dec3ed804d25b9",
        },
        "ponytail-audit": {
          repository: "ponytail",
          sourceSubpath: "skills/ponytail-audit",
          stablePath: "skills/ponytail-audit",
          treeSha256:
            "def4ae9e8598c66d63fa197d01771c923033da085eb26939333464d61da17ace",
        },
        "ponytail-debt": {
          repository: "ponytail",
          sourceSubpath: "skills/ponytail-debt",
          stablePath: "skills/ponytail-debt",
          treeSha256:
            "f9926b4440b0ce1c92008a0a2baff465bd4fdfacf3cbaf7652fe575dacc5345c",
        },
      },
    },
    topNoticeParts: {
      beforeRevision:
        "# Third-Party Notices\n\n## SBTD Workflow Onboard\n\n- Source: https://github.com/KunoLu/640-skills@",
      betweenRevisionAndStableSet:
        "\n- License: Apache-2.0\n- Retained license: onboard/runtime/LICENSE\n- Retained notice: onboard/runtime/NOTICE\n\n## Stable External Skills (stable set ",
      afterStableSet:
        ')\n\n### mattpocock-skills\n\n- Source: https://github.com/mattpocock/skills.git@3cca18b368ae95cdbdebbff572ccafa662551015\n- License: MIT\n- Retained license: onboard/runtime/assets/external-skills/stable/licenses/mattpocock-skills-LICENSE\n\n### ui-ux-pro-max-skill\n\n- Source: https://github.com/nextlevelbuilder/ui-ux-pro-max-skill.git@7f69fed6a2717900085f1bc3b263721f8ba025e2\n- License: MIT\n- Retained license: onboard/runtime/assets/external-skills/stable/licenses/ui-ux-pro-max-skill-LICENSE\n\n### ponytail\n\n- Source: https://github.com/DietrichGebert/ponytail.git@356918eba965ee1eac64bd3a7f0dd02108350de5\n- License: MIT\n- Retained license: onboard/runtime/assets/external-skills/stable/licenses/ponytail-LICENSE\n\n## Retained metadata attribution\n\n### @phosphor-icons/core@2.1.1\n\n- Applies to npm package member (relative to package root): kit/onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/phosphor-icons-upstream.json\n- Scope: 1512 metadata records; no SVG assets.\n- Source archive: https://registry.npmjs.org/@phosphor-icons/core/-/core-2.1.1.tgz\n- Source archive SHA256: 313332be6190b724da24107addd781799b48bf76b13963f24501112ffe1baadd\n\nMIT License\r\n\r\nCopyright (c) 2023 Phosphor Icons\r\n\r\nPermission is hereby granted, free of charge, to any person obtaining a copy\r\nof this software and associated documentation files (the "Software"), to deal\r\nin the Software without restriction, including without limitation the rights\r\nto use, copy, modify, merge, publish, distribute, sublicense, and/or sell\r\ncopies of the Software, and to permit persons to whom the Software is\r\nfurnished to do so, subject to the following conditions:\r\n\r\nThe above copyright notice and this permission notice shall be included in all\r\ncopies or substantial portions of the Software.\r\n\r\nTHE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR\r\nIMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,\r\nFITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE\r\nAUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER\r\nLIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,\r\nOUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE\r\nSOFTWARE.\r\n',
    },
    stableNotice:
      '# Stable External Skills\n\nThis directory contains unmodified snapshots of the External Skills used by\nthe SBTD Onboard workflow. `MANIFEST.json` records the exact upstream commit,\nsource subpath, content digest, and license files for every snapshot.\n\nThe snapshots are installation fallbacks, not local forks. Update them only\nthrough an explicit stable promotion that preserves upstream content and\nrefreshes the manifest digests and third-party notices.\n\n| Repository | License | Included notices |\n|---|---|---|\n| `mattpocock/skills` | MIT | `licenses/mattpocock-skills-LICENSE` |\n| `nextlevelbuilder/ui-ux-pro-max-skill` | MIT | `licenses/ui-ux-pro-max-skill-LICENSE` |\n| `DietrichGebert/ponytail` | MIT | `licenses/ponytail-LICENSE` |\n\n## Retained metadata attribution\n\n### @phosphor-icons/core@2.1.1\n\n- Applies to npm package member (relative to package root): kit/onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/phosphor-icons-upstream.json\n- Scope: 1512 metadata records; no SVG assets.\n- Source archive: https://registry.npmjs.org/@phosphor-icons/core/-/core-2.1.1.tgz\n- Source archive SHA256: 313332be6190b724da24107addd781799b48bf76b13963f24501112ffe1baadd\n\nMIT License\r\n\r\nCopyright (c) 2023 Phosphor Icons\r\n\r\nPermission is hereby granted, free of charge, to any person obtaining a copy\r\nof this software and associated documentation files (the "Software"), to deal\r\nin the Software without restriction, including without limitation the rights\r\nto use, copy, modify, merge, publish, distribute, sublicense, and/or sell\r\ncopies of the Software, and to permit persons to whom the Software is\r\nfurnished to do so, subject to the following conditions:\r\n\r\nThe above copyright notice and this permission notice shall be included in all\r\ncopies or substantial portions of the Software.\r\n\r\nTHE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR\r\nIMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,\r\nFITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE\r\nAUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER\r\nLIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,\r\nOUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE\r\nSOFTWARE.\r\n',
    projection: {
      policyVersion: 1,
      counts: {
        included: 261,
        omitted: 81,
        replaced: 10,
      },
    },
  };
  return cachedProfile;
}

let cachedV220Profile: StagedOldLegalProfile | undefined;

// Active reviewed v2.2.0 staged legal profile for upstream promotions.
export function getStagedV220LegalProfile(): StagedOldLegalProfile {
  if (cachedV220Profile !== undefined) return cachedV220Profile;
  cachedV220Profile = {
    canonical: {
      sourceId: "sbtd-workflow-kit-upstream",
      canonicalSourceUri: "https://github.com/KunoLu/640-skills",
      transformVersion: "p0-v4",
    },
    assets: {
      "AGENTS.global.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "AGENTS.project-omp.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "AGENTS.project-root.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "catalog.json": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      LICENSE: {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
      },
      "onboard/runtime/assets/external-skills/notices/phosphor-core-LICENSE": {
        license: "MIT",
        owner: "phosphor-icons",
        sha256:
          "ddbe6082ec3cf979db47e5af549d2849c5d6182b3e005ef91ce1dbb9eb122f11",
      },
      "onboard/runtime/assets/external-skills/notices/phosphor-core-NOTICE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "590e4eea330056be305182e6229e27f5502e30ad5cf98dbd642db5befaa6513b",
      },
      "onboard/runtime/assets/external-skills/notices/platform-design-skills-LICENSE":
        {
          license: "MIT",
          owner: "platform-design-skills",
          sha256:
            "1126322e2cc8d165adc4c792eeb195717de2bcc7b39be1ce77959d78e87ef685",
        },
      "onboard/runtime/assets/external-skills/stable/licenses/mattpocock-skills-LICENSE":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "0e7ac423bf2c6e223b7c5b156f8cf72da49d748e56a1641402c31f22ad07dbb5",
        },
      "onboard/runtime/assets/external-skills/stable/licenses/ponytail-LICENSE":
        {
          license: "MIT",
          owner: "ponytail",
          sha256:
            "fb1bc6909ac3ef82d5c22106e32ef682b0cff66788fa915fb9b53b15c9d2f3ab",
        },
      "onboard/runtime/assets/external-skills/stable/licenses/ui-ux-pro-max-skill-LICENSE":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "738f69dfa83db5c347c678fb9d90e560877059f0de93a327c39001bff92dc014",
        },
      "onboard/runtime/assets/external-skills/stable/MANIFEST.json": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/assets/external-skills/stable/skills/codebase-design/agents/openai.yaml":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "edebc9e4fcfe102114012575eaa9600b9b5fd08c311664f389c36e7bc717740f",
        },
      "onboard/runtime/assets/external-skills/stable/skills/codebase-design/DEEPENING.md":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "f3dd099ce99289bd213914d8ee3e2429b78309c3957ca4583f7659551b1d53c1",
        },
      "onboard/runtime/assets/external-skills/stable/skills/codebase-design/DESIGN-IT-TWICE.md":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "c222ab5a82e0405672eb9062d62496139a08828e45d07fc5f18e4952c10fac1a",
        },
      "onboard/runtime/assets/external-skills/stable/skills/codebase-design/SKILL.md":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "2c20617f87ec8af6a434859f381b2f061a69b530444e74eb39e78bb016a6d1e2",
        },
      "onboard/runtime/assets/external-skills/stable/skills/diagnosing-bugs/agents/openai.yaml":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "3e430dbe4334a87597488c060cb3dc3786bb00c9182877d6f5ec41f62490e90b",
        },
      "onboard/runtime/assets/external-skills/stable/skills/diagnosing-bugs/scripts/hitl-loop.template.sh":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "35103539fc36873eea36074769ad454f9379d6fc8b2dc0e26ce987fd3bfe5503",
        },
      "onboard/runtime/assets/external-skills/stable/skills/diagnosing-bugs/SKILL.md":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "849198df88cdb65fd0d97236604c1fca7ff2f22d2f705f9724a800d0266b118d",
        },
      "onboard/runtime/assets/external-skills/stable/skills/domain-modeling/ADR-FORMAT.md":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "944c92aa790e8fbdc9199640b170979abb8a34ba8d0fe18c2a01a63bce140ca0",
        },
      "onboard/runtime/assets/external-skills/stable/skills/domain-modeling/agents/openai.yaml":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "f6bf2aa996c6e6f53fdd0708e18a0d16a56aed8322cca59fedbe3c0d2c75f06b",
        },
      "onboard/runtime/assets/external-skills/stable/skills/domain-modeling/GLOSSARY-FORMAT.md":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "21dcc40cdec8e151a829b98ab1517c1867bc444e3665134a98c6983411996801",
        },
      "onboard/runtime/assets/external-skills/stable/skills/domain-modeling/SKILL.md":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "7b925d7b1e341a2eeae33ad68a8a8c0ab889a38ddd22a7598e4c240e5a7556a3",
        },
      "onboard/runtime/assets/external-skills/stable/skills/grill-me/agents/openai.yaml":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "c061e39c3e0f9d865fb1b97556d485704af2a8a58f4b8221a8917a5c2074a32b",
        },
      "onboard/runtime/assets/external-skills/stable/skills/grill-me/SKILL.md":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "caaf8b8de1684f96e26b28f3c29189db5c89cce4b73e1c93d86164f66ef88637",
        },
      "onboard/runtime/assets/external-skills/stable/skills/grill-with-docs/agents/openai.yaml":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "94cd0ab161fb468a836349f5ed482ba58ce8e709a05c57ce533d739dbd35cca9",
        },
      "onboard/runtime/assets/external-skills/stable/skills/grill-with-docs/SKILL.md":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "7de372c13488f1ee96cc11cd8907b56b6809cc93eef776eeddd37de6b6cbe3fe",
        },
      "onboard/runtime/assets/external-skills/stable/skills/grilling/agents/openai.yaml":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "1411d7df7d99b7e621a1ff8283c8133cc2464be63d064e52d8ce169c6800ee9b",
        },
      "onboard/runtime/assets/external-skills/stable/skills/grilling/SKILL.md":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "a146842ed93ca43d833550fa9adf02e58cb63c83fea9d4b4522995b82242d4e2",
        },
      "onboard/runtime/assets/external-skills/stable/skills/handoff/agents/openai.yaml":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "5c479fd562c691851690e8b18c8501045bef0943c10743d636b2fae26add1d28",
        },
      "onboard/runtime/assets/external-skills/stable/skills/handoff/SKILL.md": {
        license: "MIT",
        owner: "mattpocock-skills",
        sha256:
          "4cbb043950dad2ffd3662ff1a5a0b51ae676004b5cae10e3787e8ee7a4ee69d3",
      },
      "onboard/runtime/assets/external-skills/stable/skills/ponytail-audit/SKILL.md":
        {
          license: "MIT",
          owner: "ponytail",
          sha256:
            "2b3223a02c386d1263e1b08343cb8eb3a53e444cdafb1d79e26c8ec2a8fcad28",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ponytail-debt/SKILL.md":
        {
          license: "MIT",
          owner: "ponytail",
          sha256:
            "b5ec2762f6ba8c4af9ea7173aa6c9f91b88655a25e43f9de0264f6ce8722b25f",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ponytail-review/SKILL.md":
        {
          license: "MIT",
          owner: "ponytail",
          sha256:
            "33fe4ebe22a460924e5d4a261e223df22e409cc94ab76182bee9fb91a3ef022e",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ponytail/SKILL.md":
        {
          license: "MIT",
          owner: "ponytail",
          sha256:
            "9badd22a32e19cb884e46dfa8d3aae82bb81dfa5484105b8b4f0262df823a509",
        },
      "onboard/runtime/assets/external-skills/stable/skills/tdd/agents/openai.yaml":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "ea6f01cf1b8c06a4b0f5b649d74b1b8ce8685e72af1b38d70d877693e092af0b",
        },
      "onboard/runtime/assets/external-skills/stable/skills/tdd/mocking.md": {
        license: "MIT",
        owner: "mattpocock-skills",
        sha256:
          "3ceb807fdf4a47d6a93d4d9a891e5ba6d362a6247bd08adc451feebfc17361ef",
      },
      "onboard/runtime/assets/external-skills/stable/skills/tdd/SKILL.md": {
        license: "MIT",
        owner: "mattpocock-skills",
        sha256:
          "5505d25bbaa8fc14a79e4d20163936958992a2995b7f1dd1d6197edc9ed722e0",
      },
      "onboard/runtime/assets/external-skills/stable/skills/tdd/tests.md": {
        license: "MIT",
        owner: "mattpocock-skills",
        sha256:
          "859f9e592c188fda4fc7277dd180e4ce9c7a2e13f6efe1f6f29eccc9d28c106a",
      },
      "onboard/runtime/assets/external-skills/stable/skills/to-spec/agents/openai.yaml":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "1c5b4d1e3d8e52287ef19cc2742fdbbfae1914ac75d33af3e4c8174f08cc55bb",
        },
      "onboard/runtime/assets/external-skills/stable/skills/to-spec/SKILL.md": {
        license: "MIT",
        owner: "mattpocock-skills",
        sha256:
          "43ad9cf318e5e7d3d1fa360253a37021796dc87a0c2e595ad262661a10f85088",
      },
      "onboard/runtime/assets/external-skills/stable/skills/to-tickets/agents/openai.yaml":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "21bc6215fffcd7614e9f772bb1760e87cc5fc7dcc707e7d282bc9414267a6090",
        },
      "onboard/runtime/assets/external-skills/stable/skills/to-tickets/SKILL.md":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "56ec23c5b2782785d4e65bff9e315b6d3aeb4ef977c174a219e99489fada1995",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/app-interface.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "331e7cf2c0b222d80c566c5f255c63cb339f65bfd02e471a720f28e4864a9f08",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/catalog-summary.json":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "b27655fbce8fec64b7ab7ec6ac11f079a0e6ab29a5c2785d624cedc96dd0742f",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/charts.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "4115cf1120680f2cedef0676cb648f30c7ef4699e2a947535d4113e71ed3b12a",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/colors.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "8162429222bce22df62b564085946a30d07cc9722c58d0a3a494bd0d1d00841c",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/data-provenance.json":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "e29a3aab8d8418a23f67e00a8e8f3064afe4eea1183540ec4af374ec6f4fc938",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/google-font-licenses.json":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "35688523f2955795caa1a47c53b83099e60c1708461476f9cc3a050cf3b0148a",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/google-fonts.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "1c8c3b2ea1faf6a1012da463756def8b3889db33f2226f0343bb4daa80307d03",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/icons.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "50816c6012030178195a16ee481ebf58b47bd985d70e8ec58886cc83f6eddafc",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/landing.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "9a2edd3bb676c2a58f00ade7a062e285222d4297bfd847c8d5b056f0dbbf52d0",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/motion.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "381affe8df8ea1f66fbbda2598827f9f54299107bbe6a1b4e9b68f6b62091ceb",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/phosphor-icons-upstream.json":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "2399325233b277b5c97a80e6a5e8941154f5d057beee4e7613db87c87d700236",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/products.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "5756125e2b0e0d2360926f175d0975c8cd846c7589e5e2ce02631ff645e66361",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/react-performance.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "3d925802539abac5afeb63ae8aa1960b7229ad271b3a47caed40ab2d97ad0734",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/angular.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "704be83f2bad30c7e6de01afb113ffa01e0c458762f48b7102f31ba2367b5553",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/astro.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "2c2f55fadaafc05e04cc321c8194a1a28b656e6757fe2ba316f41b16428299c6",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/avalonia.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "442fca14675a020683473e7e49f08abb27b9df0765c80efe54aef61f1a4ac258",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/flutter.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "64dba0ac17349f28bce517a0f5f48c54d9ed2e487ec0c0258303463b382f41a0",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/html-tailwind.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "d05a581d20af57b8ca0104a6d31d90a07c437d500662a96c3029fc2f9a4678ee",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/javafx.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "2e819b8d5abdd23ad4dae0991650fdb57af497aabd68b37463aa9c442944c869",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/jetpack-compose.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "699de218b286948eaec7d15767b6e1350ee299167e49bf476d82e3ff58724e0a",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/laravel.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "854ea4daa5fc61292d22235ad33b49ba3fe22423c3de8d3cb03758ffed3b59f9",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/nextjs.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "ecd2c27b2ea0127d203ae726060efcdd7335b5e83f96b99e4f3befbbfeebd5a4",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/nuxt-ui.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "9c0179d559abe39ad63b958b54cb29c82be1dd20706430476096ea8967bfa328",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/nuxtjs.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "3d9b54ed2d151bd9c86e9e5609b8a6f88a00c4c52fa601a30af96c49b2c4d176",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/react-native.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "ba31dd9c0c04da6bc02a74448bf121f9c0728ae5ba3b4d47b487778b0a1135b5",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/react.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "4dd176a9787e5c6306b5df94158d75955adcdc6edab41ce5286641a5842303c1",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/shadcn.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "e56cfde5b74907836ac3582a4779d5b7f3d206a702ab81b8669a1b668c3eeb51",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/svelte.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "f6e379ba802941ba26b01d4ffbe3cd39120f2587659a1d93851c707f66bc13db",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/swiftui.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "bdd9231ff3ad658f4e7c063e1eb49df2fd09ac8d90631a86df899b39833b9623",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/threejs.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "155d583b9c64da0df4b6c6cb060c02eab222505e0734d6353da02c9e2b5d982b",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/uno.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "a0474363e4225b5367214d5675fd3e075f137026f9500f0d04357882ef4f6d48",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/uwp.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "c409f08c1fbba1f1029f1acaa554e7b4471cc85517a5751c9f2e62465badcd5c",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/vue.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "b655f1ebb9dff2652d15981f31b1784c8a6d4759efd2815a14f3088257569f95",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/winui.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "e676dc1c13ee6c205c40b0746f1335150a346c7a49a0616d2545bc3d2c930c85",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/stacks/wpf.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "9781a9950b20333637b30a02e498b7efca21b618a3eeb8665836f3ac6e974da7",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/styles.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "a9b6cadbd1cb9e7cb8398a3b445e0691d01e42ed5e5efa60a5d0c08c99c8100d",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/typography.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "321fc446e89024488ebae96dda93efc4d2307bd8bddb240857ad51364f6782c8",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/ui-reasoning.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "f0774dd741cecdad5eec842034bd6d5e9ea50e9f220a1910069748daa0bb8e9a",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/ux-guidelines.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "d63dc39439cf615cdccfdf7acd2301e0c3ce5e1e56a89b60617fa190f7511512",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/references/pro-rules.md":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "d28442d61c310b49c054a4ea736f89fb3008beebdbbc38c4b3a540b8f7fadf23",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/references/quick-reference.md":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "fc53ccfafaa08d40d7326e34e88e9387df60b4256cd649d34dcae0284f247949",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/core.py":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "caf92bdcf2579c9a7d6af4f53c54ee9d3c8f05472cfab77aaec38bef120ec63e",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/design_system.py":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "e7d1c94c4b2eada17c5551157668362659ccf9626d34dbd58e68142410f90103",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/reasoning_contract.py":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "b8bac1af82aa280d3e06f00aabaeac4337e632996b07fed874e2b6ee6e9c5913",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/search.py":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "9fd5acc991142fd43c3afe7be0f6720911b668f3988b34e74b5cbc41d58e7947",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/fixtures/catalogs/google-api.json":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "22d8dc81a7d6827b7e8b64b53e7d184210fb9759e8e294e0d5133c81cc460176",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/fixtures/catalogs/google-catalog.json":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "c608ad5c4084ebc50a4bbbfb69ea2456c01fd5519c457e18410fffd250ae948f",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/fixtures/catalogs/google-existing.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "4e0761b839dc6b2187a370e82eddc0aed8a7ff10c09e28dd814bb3656dac595b",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/fixtures/catalogs/google-metadata.json":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "30bffc29ae348416a2de2f9c6c418e768e4578f136b0f4bac5d2f70124f2e9ba",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/fixtures/catalogs/google-overrides.json":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "6243a48a4619986768c4628e2d0c98ff195beba71ba9be5df8f0c52fc6d90c0b",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/fixtures/catalogs/icons-curated.csv":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "68362c9a700c13b96f000784a0198c1c7e117a7088a01c85744e44233038fe9d",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/fixtures/catalogs/phosphor-core.json":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "ae4d0bb076240824e1b643c2270d1f8cc0952a69502ec1e622b7dedd85b930bb",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/fixtures/catalogs/phosphor-package.json":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "500588c757d6de03e3d7e69b27a8b8b1f88ccf6bb0333e4c1e9b0d6a4f112475",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/fixtures/catalogs/phosphor-react-exports.json":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "d79f2ee0afdbc2f87776733e145df3538a16a25d7c2fba0056bb48295dad0ded",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/fixtures/catalogs/phosphor-react-package.json":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "1c57a1d76bcc0cdd3632d4c18b9c0e79576b4591df39831c9607e5d0eb4f2cec",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/fixtures/relevance-baseline.json":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "0df200fc54c1cb97a52d6775e7f501509163cea8f8b73fd7268429bc1f835afe",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/fixtures/relevance-cases.json":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "e77d36eebbf6ddc2860946a02cdb659351da6c09f2688f1ed30939a418099646",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/fixtures/relevance-thresholds.json":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "8b1d1c87cecb51db673b7d50e5f6cf29169edfa857853accd1ed80fce3fb4e09",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/test_catalog_refresh.py":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "3e2ca5d12702318f641ae62d0c14f22a3bcc84d84e79b863c0e947d475604adb",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/test_catalog_summary_line_endings.py":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "fa6ff09f0ec2c99013588c77397f5082dddebe8f467e94c5f8378ec9595f4989",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/test_core_data_quality.py":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "3ffc6b4905c9ea26d7ac4527ab154d153584231aee71b2ae4bd017977fa09cc5",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/test_core.py":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "3527fe2f4b852f69f07c17ddc0d615d9a6e025c924e45a33985579a94a8d2118",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/test_data_contracts.py":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "0360d6e10080c0bca214f2b0bbad582ba50702a542ce21013351aca54938df3a",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/test_design_system_mode.py":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "95ad2c154349f7021f55a558f8dcdd71df1a24fcf531a4364a8e49526a0865ef",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/test_design_system_stack.py":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "83d09ffe8cfbf7b265f362129f061dfe8e5e167ce5db43adaead197cabc9ca38",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/test_ime_composition.py":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "6718a0420a5c791c912763ad9d1b66e824b3b55240bc91242a5cccf13482416d",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/test_native_desktop_stack_freshness.py":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "3942845712b9a829323cd3568511483135f2a8c7cd79ccf61679da4b0f624dbb",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/test_relevance_evaluator.py":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "2fe56a4d6fe5fff15ff592274b0eeaba925146cefea6c0fa29d8f1b77c9aca1f",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/test_rtl_support.py":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "fb1c42f782d1929959c5adaefb8169b187b1446a17720ed4f0691b1cd3bb7898",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/test_skill_script_paths.py":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "7cec24b94be771bc60bc84f8993e614bb16d4047930e1dd3d3bed91628311d44",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/test_style_taxonomy.py":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "58c14be6c741de5382e3aeca858480570ba96d374532c3b22f44851a02d3076b",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/test_text_layout_resilience.py":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "b51d32ee8a15505b87cb81957fb2d1b385e041e8beb4463c311d236bfd29ebd4",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/tests/test_web_stack_freshness.py":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "83a6d597410f442441cdb17d0913be151404a608ada6a2487dd2bfe2fbf31e5d",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/scripts/validate_data.py":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "a599aa256049cf30954d1f164721b99e453eb7e4cb8241bcab2d5573e6cf58b8",
        },
      "onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/SKILL.md":
        {
          license: "MIT",
          owner: "ui-ux-pro-max-skill",
          sha256:
            "14f43337edfbf7822e091428e4ae0c6f92f86e3353deda6a30f6613121e2cf2d",
        },
      "onboard/runtime/assets/external-skills/stable/skills/writing-for-agents/agents/openai.yaml":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "eacb24b2a618cfb81dacb0416f4fdd75ddf3a8060f8ddb99aae1b1e301907e4b",
        },
      "onboard/runtime/assets/external-skills/stable/skills/writing-for-agents/SKILL-MECHANICS.md":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "c768e6307c7c10728c401c213f2c4ba71c542127eeb7ad2956aabd15a0fa0059",
        },
      "onboard/runtime/assets/external-skills/stable/skills/writing-for-agents/SKILL.md":
        {
          license: "MIT",
          owner: "mattpocock-skills",
          sha256:
            "551adca942227b44192edba88acd4e8db911f0121ce58ad16944ccf6a896a74a",
        },
      "onboard/runtime/assets/external-skills/stable/THIRD_PARTY_NOTICES.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/assets/migration-legacy-ownership.json": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "8291379aa33c25bf2121ba845febaa5f98c8975aa16323ca397e27be74b885a3",
      },
      "onboard/runtime/assets/migration-local-ignore.txt": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "0503af004d4bb2ba82cd08091e6f3eb92be1a950764d27c71f2f576f8db2df72",
      },
      "onboard/runtime/assets/migration-paused-agents.txt": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "854a681d0849eeeaf9d01fb185d6d5005f74ce8e2c7fec867848dcd632886297",
      },
      "onboard/runtime/assets/routing-approval.pub": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "9d5bb87bd212c0980784dbc2d02ddbc50fa8df901c77ac992801b4df98583301",
      },
      "onboard/runtime/assets/runtime-lineage.json": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "368a1dcbcbdc41b8ce3d14a4a1164a00fc412110871f5872c7d44e449672f73f",
      },
      "onboard/runtime/assets/runtime-lineage.pub": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "2de10efa498a71408a2955aeefceb0eef4cfbcd44196516e9a2fe3af980b93bf",
      },
      "onboard/runtime/catalog.json": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/catalog.schema.json": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/examples/catalog.minimal.json": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/LICENSE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
      },
      "onboard/runtime/NOTICE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "149a47a04200b541fd8ecf770f9da367af65f788fe5f7f46633a03ab7b24a312",
      },
      "onboard/runtime/onboard-contracts.schema.json": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/requirements.txt": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/onboard_arguments.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/onboard_contracts.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/onboard.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_backup_retention.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_cleanup_legacy.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_cleanup_targets.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_cleanup_upgrade.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_deployment_smoke.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_deployment.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_external_notices.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_handoff.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_identity.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_installer_omp.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_language_tooling.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_launcher_retirement.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_migration_files.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_migration_legacy.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_migration_plan.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_migration_verify.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_migration.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_omp_sources.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_onboard_retirement.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_probe_links.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_project.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_reconciliation.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_recovery.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_retirement_paths.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_retirement_permissions.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_retirement.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_task_document.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_task_routing.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_task_state.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_task_sync.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_trellis_uninstall.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_upgrade_cli.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_upgrade_hosts.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_upgrade_inventory.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_upgrade_paths.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_upgrade.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/scripts/sbtd_windows_cleanup_tree.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/project/gitignore.template": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/book-ddd-distilled-modeling/LICENSE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
      },
      "onboard/runtime/templates/skills/book-ddd-distilled-modeling/NOTICE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "8eba762aba6bfaea156420944c443c487ed36ea2471099f42dd834121f9545e4",
      },
      "onboard/runtime/templates/skills/book-ddd-distilled-modeling/SKILL.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/book-ddia-data-design/LICENSE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
      },
      "onboard/runtime/templates/skills/book-ddia-data-design/NOTICE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "8eba762aba6bfaea156420944c443c487ed36ea2471099f42dd834121f9545e4",
      },
      "onboard/runtime/templates/skills/book-ddia-data-design/SKILL.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/book-legacy-change-safety/LICENSE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
      },
      "onboard/runtime/templates/skills/book-legacy-change-safety/NOTICE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "8eba762aba6bfaea156420944c443c487ed36ea2471099f42dd834121f9545e4",
      },
      "onboard/runtime/templates/skills/book-legacy-change-safety/SKILL.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/book-refactoring-pass/LICENSE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
      },
      "onboard/runtime/templates/skills/book-refactoring-pass/NOTICE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "8eba762aba6bfaea156420944c443c487ed36ea2471099f42dd834121f9545e4",
      },
      "onboard/runtime/templates/skills/book-refactoring-pass/SKILL.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/book-release-readiness/LICENSE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
      },
      "onboard/runtime/templates/skills/book-release-readiness/NOTICE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "8eba762aba6bfaea156420944c443c487ed36ea2471099f42dd834121f9545e4",
      },
      "onboard/runtime/templates/skills/book-release-readiness/SKILL.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/gherkin-bdd/LICENSE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
      },
      "onboard/runtime/templates/skills/gherkin-bdd/NOTICE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "8eba762aba6bfaea156420944c443c487ed36ea2471099f42dd834121f9545e4",
      },
      "onboard/runtime/templates/skills/gherkin-bdd/SKILL.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/knowledge-base-integration/LICENSE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
      },
      "onboard/runtime/templates/skills/knowledge-base-integration/NOTICE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "8eba762aba6bfaea156420944c443c487ed36ea2471099f42dd834121f9545e4",
      },
      "onboard/runtime/templates/skills/knowledge-base-integration/references/artifact-manifest.schema.json":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/knowledge-base-integration/references/deployment-manifest.example.yaml":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/knowledge-base-integration/references/deployment-manifest.schema.json":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/knowledge-base-integration/references/evidence-decision.schema.json":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/knowledge-base-integration/references/metrics.schema.json":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/knowledge-base-integration/references/product.example.yaml":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/knowledge-base-integration/references/product.schema.json":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/knowledge-base-integration/references/revision-set.schema.json":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/knowledge-base-integration/references/runner-job.schema.json":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/knowledge-base-integration/references/runner-result.schema.json":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/knowledge-base-integration/references/runtime-contract.md":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/knowledge-base-integration/references/workspace.local.example.yaml":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/knowledge-base-integration/references/workspace.schema.json":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/knowledge-base-integration/requirements.txt":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/knowledge-base-integration/scripts/knowledge_base_p1.py":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/knowledge-base-integration/SKILL.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/lessons-record/LICENSE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
      },
      "onboard/runtime/templates/skills/lessons-record/NOTICE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "8eba762aba6bfaea156420944c443c487ed36ea2471099f42dd834121f9545e4",
      },
      "onboard/runtime/templates/skills/lessons-record/references/identity-migration.md":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/lessons-record/SKILL.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/maestro-mobile-e2e/LICENSE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
      },
      "onboard/runtime/templates/skills/maestro-mobile-e2e/NOTICE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "8eba762aba6bfaea156420944c443c487ed36ea2471099f42dd834121f9545e4",
      },
      "onboard/runtime/templates/skills/maestro-mobile-e2e/references/ios-real-device-setup.md":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/maestro-mobile-e2e/references/lessons-index.md":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/maestro-mobile-e2e/SKILL.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/project-validation/LICENSE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
      },
      "onboard/runtime/templates/skills/project-validation/NOTICE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "8eba762aba6bfaea156420944c443c487ed36ea2471099f42dd834121f9545e4",
      },
      "onboard/runtime/templates/skills/project-validation/references/run-summary.zh-CN.md.template":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/project-validation/references/validation-evidence-contract.md":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/project-validation/references/validation-evidence.schema.json":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/project-validation/references/validation-evidence.v2.schema.json":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/project-validation/requirements.txt": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/project-validation/scripts/validate_validation_evidence.py":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/project-validation/SKILL.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/sbtd-task/LICENSE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
      },
      "onboard/runtime/templates/skills/sbtd-task/NOTICE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "8eba762aba6bfaea156420944c443c487ed36ea2471099f42dd834121f9545e4",
      },
      "onboard/runtime/templates/skills/sbtd-task/references/handoff.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/sbtd-task/references/methods.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/sbtd-task/references/presentation.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/sbtd-task/references/state.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/sbtd-task/references/strict.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/sbtd-task/references/task-data.schema.json":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/sbtd-task/references/tooling.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/sbtd-task/SKILL.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/seo-geo/LICENSE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
      },
      "onboard/runtime/templates/skills/seo-geo/NOTICE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "be9cb9e085b8ca791638a4ee50d9f72876ebdd4a570df4439b30c4fa1d4562a2",
      },
      "onboard/runtime/templates/skills/seo-geo/references/geo-research.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/seo-geo/references/google-docs-summary.md":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/seo-geo/references/platform-algorithms.md":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/seo-geo/references/schema-templates.md":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/seo-geo/references/seo-checklist.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/seo-geo/references/tools-and-apis.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/seo-geo/scripts/autocomplete_ideas.py":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/seo-geo/scripts/backlinks.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/seo-geo/scripts/competitor_gap.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/seo-geo/scripts/credential.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/seo-geo/scripts/dataforseo_api.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/seo-geo/scripts/domain_overview.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/seo-geo/scripts/keyword_research.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/seo-geo/scripts/related_keywords.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/seo-geo/scripts/seo_audit.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/seo-geo/scripts/serp_analysis.py": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/seo-geo/SKILL.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/agents/openai.yaml":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/assets/templates/auth-fixture.ts.template":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/assets/templates/github-actions-e2e.yml.template":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/assets/templates/package-scripts.json.template":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/assets/templates/page-object.ts.template":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/assets/templates/page-spec.ts.template":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/assets/templates/playwright.config.ts.template":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/assets/templates/summary.zh-CN.md.template":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/gitignore.template":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/LICENSE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
      },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/NOTICE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "8eba762aba6bfaea156420944c443c487ed36ea2471099f42dd834121f9545e4",
      },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/README.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/README.zh-CN.md":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/references/coverage-rubric.md":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/references/output-contract.md":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/scripts/analyze_failures.py":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/scripts/audit_selectors.py":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/scripts/check_coverage.py":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/scripts/generate_manifest.py":
        {
          license: "Apache-2.0",
          owner: "first-party",
        },
      "onboard/runtime/templates/skills/web-ui-autotest-generator/SKILL.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "onboard/runtime/upgrade.schema.json": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "THIRD_PARTY_NOTICES.md": {
        license: "Apache-2.0",
        owner: "first-party",
      },
      "third-party/sbtd-workflow-onboard/LICENSE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
      },
      "third-party/sbtd-workflow-onboard/NOTICE": {
        license: "Apache-2.0",
        owner: "first-party",
        sha256:
          "149a47a04200b541fd8ecf770f9da367af65f788fe5f7f46633a03ab7b24a312",
      },
    },
    overlayPaths: [
      "AGENTS.global.md",
      "AGENTS.project-root.md",
      "onboard/runtime/catalog.json",
      "onboard/runtime/catalog.schema.json",
      "onboard/runtime/templates/project/gitignore.template",
      "onboard/runtime/templates/skills/gherkin-bdd/SKILL.md",
      "onboard/runtime/templates/skills/seo-geo/references/schema-templates.md",
      "onboard/runtime/templates/skills/web-ui-autotest-generator/README.md",
      "onboard/runtime/templates/skills/web-ui-autotest-generator/README.zh-CN.md",
    ],
    ledger: {
      schemaVersion: 1,
      repositories: {
        "mattpocock-skills": {
          url: "https://github.com/mattpocock/skills.git",
          revision: "4ae2317ddb22b046e26455e4f9c9b3aaaf62212d",
          license: "MIT",
          licenseFiles: [
            {
              source: "LICENSE",
              stablePath: "licenses/mattpocock-skills-LICENSE",
            },
          ],
        },
        "ui-ux-pro-max-skill": {
          url: "https://github.com/nextlevelbuilder/ui-ux-pro-max-skill.git",
          revision: "6ae86f61f520d6ca229d2f40e070410638c908c5",
          license: "MIT",
          licenseFiles: [
            {
              source: "LICENSE",
              stablePath: "licenses/ui-ux-pro-max-skill-LICENSE",
            },
          ],
        },
        ponytail: {
          url: "https://github.com/DietrichGebert/ponytail.git",
          revision: "96608e078b2d5ea607c5c3b8b5a54d1c1fba6846",
          license: "MIT",
          licenseFiles: [
            {
              source: "LICENSE",
              stablePath: "licenses/ponytail-LICENSE",
            },
          ],
        },
      },
      skills: {
        "diagnosing-bugs": {
          repository: "mattpocock-skills",
          sourceSubpath: "skills/engineering/diagnosing-bugs",
          stablePath: "skills/diagnosing-bugs",
          treeSha256:
            "d4e28933e6a142aebfb6923e97a38988dde07e43fc32c679398f1af4ca0fc3c7",
        },
        tdd: {
          repository: "mattpocock-skills",
          sourceSubpath: "skills/engineering/tdd",
          stablePath: "skills/tdd",
          treeSha256:
            "bb489703746482dfa35d42352e71c582a600cc1d263bd912c8cd3f3bbaf95358",
        },
        "grill-me": {
          repository: "mattpocock-skills",
          sourceSubpath: "skills/productivity/grill-me",
          stablePath: "skills/grill-me",
          treeSha256:
            "1d7b1f48eb68647a94058d75d80902c351adb013a93bdb98c1218fffb2896bc3",
        },
        "grill-with-docs": {
          repository: "mattpocock-skills",
          sourceSubpath: "skills/engineering/grill-with-docs",
          stablePath: "skills/grill-with-docs",
          treeSha256:
            "04ba6a6139df57e6a011eb79311212fa5f3dc47ec6177845d1defea19c68bb60",
        },
        grilling: {
          repository: "mattpocock-skills",
          sourceSubpath: "skills/productivity/grilling",
          stablePath: "skills/grilling",
          treeSha256:
            "3a7559839f45dfa4491f045d56647148c2b90f0e5ce0b5355301ef0e6d1bc428",
        },
        "domain-modeling": {
          repository: "mattpocock-skills",
          sourceSubpath: "skills/engineering/domain-modeling",
          stablePath: "skills/domain-modeling",
          treeSha256:
            "c0bd13ce078a3c8eb5507fc9067165dad89b10f11b33b26e29a5c62f9c840bd2",
        },
        "codebase-design": {
          repository: "mattpocock-skills",
          sourceSubpath: "skills/engineering/codebase-design",
          stablePath: "skills/codebase-design",
          treeSha256:
            "5c0afe7f4a973e359b43b3b0fe56ec5bc64d7e09e3b709f9c539324c66a51760",
        },
        handoff: {
          repository: "mattpocock-skills",
          sourceSubpath: "skills/productivity/handoff",
          stablePath: "skills/handoff",
          treeSha256:
            "e944968db81fc9b7c7baa3757431e7d54289bf5661150a962591e23916f5c60d",
        },
        "writing-for-agents": {
          repository: "mattpocock-skills",
          sourceSubpath: "skills/productivity/writing-for-agents",
          stablePath: "skills/writing-for-agents",
          treeSha256:
            "4ea87a30fea2e91ac4a24fb3f0aa2a2ba3bc5273634fb573cfdb254781f34713",
        },
        "to-spec": {
          repository: "mattpocock-skills",
          sourceSubpath: "skills/engineering/to-spec",
          stablePath: "skills/to-spec",
          treeSha256:
            "b913e4b0bdffff43ea38fc6874d238663039eb8ab73755fc300a541df877d1a9",
        },
        "to-tickets": {
          repository: "mattpocock-skills",
          sourceSubpath: "skills/engineering/to-tickets",
          stablePath: "skills/to-tickets",
          treeSha256:
            "98422855972ffb35bf33ce3eee1c1255f58e81cf801d6d3fc0185bb8e0351839",
        },
        "ui-ux-pro-max": {
          repository: "ui-ux-pro-max-skill",
          sourceSubpath: ".claude/skills/ui-ux-pro-max",
          stablePath: "skills/ui-ux-pro-max",
          treeSha256:
            "061d8392057f534c54cca2544e6d0274340db578d727d0f940f0f7d28555895b",
        },
        ponytail: {
          repository: "ponytail",
          sourceSubpath: "skills/ponytail",
          stablePath: "skills/ponytail",
          treeSha256:
            "0bad474975ff44dbcafb3b3f078c48186722ae19d587b05bca3096ca83b8d062",
        },
        "ponytail-review": {
          repository: "ponytail",
          sourceSubpath: "skills/ponytail-review",
          stablePath: "skills/ponytail-review",
          treeSha256:
            "1b908dce7bf348c77530462ad51d75d0d2761b10b4de910dc0d8743e6e8ae5c5",
        },
        "ponytail-audit": {
          repository: "ponytail",
          sourceSubpath: "skills/ponytail-audit",
          stablePath: "skills/ponytail-audit",
          treeSha256:
            "a01e898a4683081ffd344fbdf012a079600ca6e55abc6ab57f4b0fff355e9cd3",
        },
        "ponytail-debt": {
          repository: "ponytail",
          sourceSubpath: "skills/ponytail-debt",
          stablePath: "skills/ponytail-debt",
          treeSha256:
            "cf0269d6176c3591c5fa5d39b38e5ebfac88b8ed1a3a449cf33c190772f24ae8",
        },
      },
    },
    topNoticeParts: {
      beforeRevision:
        "# Third-Party Notices\n\n## SBTD Workflow Onboard\n\n- Source: https://github.com/KunoLu/640-skills@",
      betweenRevisionAndStableSet:
        "\n- License: Apache-2.0\n- Retained license: onboard/runtime/LICENSE\n- Retained notice: onboard/runtime/NOTICE\n\n## Stable External Skills (stable set ",
      afterStableSet:
        ')\n\n### mattpocock-skills\n\n- Source: https://github.com/mattpocock/skills.git@4ae2317ddb22b046e26455e4f9c9b3aaaf62212d\n- License: MIT\n- Retained license: onboard/runtime/assets/external-skills/stable/licenses/mattpocock-skills-LICENSE\n\n### ui-ux-pro-max-skill\n\n- Source: https://github.com/nextlevelbuilder/ui-ux-pro-max-skill.git@6ae86f61f520d6ca229d2f40e070410638c908c5\n- License: MIT\n- Retained license: onboard/runtime/assets/external-skills/stable/licenses/ui-ux-pro-max-skill-LICENSE\n\n### ponytail\n\n- Source: https://github.com/DietrichGebert/ponytail.git@96608e078b2d5ea607c5c3b8b5a54d1c1fba6846\n- License: MIT\n- Retained license: onboard/runtime/assets/external-skills/stable/licenses/ponytail-LICENSE\n\n## Retained metadata attribution\n\n### @phosphor-icons/core@2.1.1\n\n- Applies to npm package member (relative to package root): kit/onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/phosphor-icons-upstream.json\n- Scope: 1512 metadata records; no SVG assets.\n- Retained notice: onboard/runtime/assets/external-skills/notices/phosphor-core-NOTICE\n- Retained license: onboard/runtime/assets/external-skills/notices/phosphor-core-LICENSE\n\nThe metadata in data/phosphor-icons-upstream.json is derived from\n@phosphor-icons/core (https://github.com/phosphor-icons/core).\nCopyright (c) 2023 Phosphor Icons. See phosphor-core-LICENSE.\nThis notice applies to that metadata, not to the entire Skill.\n\nMIT License\r\n\r\nCopyright (c) 2023 Phosphor Icons\r\n\r\nPermission is hereby granted, free of charge, to any person obtaining a copy\r\nof this software and associated documentation files (the "Software"), to deal\r\nin the Software without restriction, including without limitation the rights\r\nto use, copy, modify, merge, publish, distribute, sublicense, and/or sell\r\ncopies of the Software, and to permit persons to whom the Software is\r\nfurnished to do so, subject to the following conditions:\r\n\r\nThe above copyright notice and this permission notice shall be included in all\r\ncopies or substantial portions of the Software.\r\n\r\nTHE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR\r\nIMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,\r\nFITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE\r\nAUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER\r\nLIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,\r\nOUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE\r\nSOFTWARE.\r\n',
    },
    stableNotice:
      '# Stable External Skills\n\nThis directory contains unmodified snapshots of the External Skills used by\nthe SBTD Onboard workflow. `MANIFEST.json` records the exact upstream commit,\nsource subpath, content digest, and license files for every snapshot.\n\nThe snapshots are installation fallbacks, not local forks. Update them only\nthrough an explicit stable promotion that preserves upstream content and\nrefreshes the manifest digests and third-party notices.\n\n| Repository | License | Included notices |\n|---|---|---|\n| `mattpocock/skills` | MIT | `licenses/mattpocock-skills-LICENSE` |\n| `nextlevelbuilder/ui-ux-pro-max-skill` | MIT | `licenses/ui-ux-pro-max-skill-LICENSE` |\n| `DietrichGebert/ponytail` | MIT | `licenses/ponytail-LICENSE` |\n\n## Retained metadata attribution\n\n### @phosphor-icons/core@2.1.1\n\n- Applies to npm package member (relative to package root): kit/onboard/runtime/assets/external-skills/stable/skills/ui-ux-pro-max/data/phosphor-icons-upstream.json\n- Scope: 1512 metadata records; no SVG assets.\n- Retained notice: onboard/runtime/assets/external-skills/notices/phosphor-core-NOTICE\n- Retained license: onboard/runtime/assets/external-skills/notices/phosphor-core-LICENSE\n\nThe metadata in data/phosphor-icons-upstream.json is derived from\n@phosphor-icons/core (https://github.com/phosphor-icons/core).\nCopyright (c) 2023 Phosphor Icons. See phosphor-core-LICENSE.\nThis notice applies to that metadata, not to the entire Skill.\n\nMIT License\r\n\r\nCopyright (c) 2023 Phosphor Icons\r\n\r\nPermission is hereby granted, free of charge, to any person obtaining a copy\r\nof this software and associated documentation files (the "Software"), to deal\r\nin the Software without restriction, including without limitation the rights\r\nto use, copy, modify, merge, publish, distribute, sublicense, and/or sell\r\ncopies of the Software, and to permit persons to whom the Software is\r\nfurnished to do so, subject to the following conditions:\r\n\r\nThe above copyright notice and this permission notice shall be included in all\r\ncopies or substantial portions of the Software.\r\n\r\nTHE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR\r\nIMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,\r\nFITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE\r\nAUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER\r\nLIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,\r\nOUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE\r\nSOFTWARE.\r\n',
    projection: {
      policyVersion: 1,
      counts: {
        included: 271,
        omitted: 94,
        replaced: 9,
      },
    },
  };
  return cachedV220Profile;
}

// Fixed v2.3.0 inventory reviewed against the locked supplier and OMP decisions.
export const stagedV230LegalProfile: StagedOldLegalProfile = {
  canonical: {
    sourceId: "sbtd-workflow-kit-upstream",
    canonicalSourceUri: "https://github.com/KunoLu/640-skills",
    transformVersion: "p0-v5",
  },
  assets: {
    "AGENTS.global.md": { owner: "first-party", license: "Apache-2.0" },
    "AGENTS.project-omp.md": { owner: "first-party", license: "Apache-2.0" },
    "AGENTS.project-root.md": { owner: "first-party", license: "Apache-2.0" },
    "catalog.json": { owner: "first-party", license: "Apache-2.0" },
    LICENSE: {
      owner: "first-party",
      license: "Apache-2.0",
      sha256:
        "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
    },
    "onboard/runtime/assets/external-skills/notices/platform-design-skills-LICENSE":
      {
        owner: "platform-design-skills",
        license: "MIT",
        sha256:
          "1126322e2cc8d165adc4c792eeb195717de2bcc7b39be1ce77959d78e87ef685",
      },
    "onboard/runtime/assets/external-skills/stable/licenses/impeccable-LICENSE":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "02bb8c3b4e70190e3986c0404ad2fd8d639b4f534252d82379cc1b502b6d1812",
      },
    "onboard/runtime/assets/external-skills/stable/licenses/impeccable-NOTICE.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "8c71f64b2cfcfedcb927ae7e3ef2220279f5c516611d3f5487b291add8cc1308",
      },
    "onboard/runtime/assets/external-skills/stable/licenses/mattpocock-skills-LICENSE":
      {
        owner: "mattpocock-skills",
        license: "MIT",
        sha256:
          "0e7ac423bf2c6e223b7c5b156f8cf72da49d748e56a1641402c31f22ad07dbb5",
      },
    "onboard/runtime/assets/external-skills/stable/licenses/ponytail-LICENSE": {
      owner: "ponytail",
      license: "MIT",
      sha256:
        "fb1bc6909ac3ef82d5c22106e32ef682b0cff66788fa915fb9b53b15c9d2f3ab",
    },
    "onboard/runtime/assets/external-skills/stable/licenses/shadcn-ui-LICENSE.md":
      {
        owner: "shadcn-ui",
        license: "MIT",
        sha256:
          "1564074e13439397221ffd522e2e504d56561994a23d371aa5e3ad43e4f5423f",
      },
    "onboard/runtime/assets/external-skills/stable/MANIFEST.json": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/assets/external-skills/stable/skills/codebase-design/DEEPENING.md":
      {
        owner: "mattpocock-skills",
        license: "MIT",
        sha256:
          "f3dd099ce99289bd213914d8ee3e2429b78309c3957ca4583f7659551b1d53c1",
      },
    "onboard/runtime/assets/external-skills/stable/skills/codebase-design/DESIGN-IT-TWICE.md":
      {
        owner: "mattpocock-skills",
        license: "MIT",
        sha256:
          "c222ab5a82e0405672eb9062d62496139a08828e45d07fc5f18e4952c10fac1a",
      },
    "onboard/runtime/assets/external-skills/stable/skills/codebase-design/SKILL.md":
      {
        owner: "mattpocock-skills",
        license: "MIT",
        sha256:
          "2c20617f87ec8af6a434859f381b2f061a69b530444e74eb39e78bb016a6d1e2",
      },
    "onboard/runtime/assets/external-skills/stable/skills/diagnosing-bugs/scripts/hitl-loop.template.sh":
      {
        owner: "mattpocock-skills",
        license: "MIT",
        sha256:
          "35103539fc36873eea36074769ad454f9379d6fc8b2dc0e26ce987fd3bfe5503",
      },
    "onboard/runtime/assets/external-skills/stable/skills/diagnosing-bugs/SKILL.md":
      {
        owner: "mattpocock-skills",
        license: "MIT",
        sha256:
          "2c7bac2d30653ca409790cf33b047722ce9f5f87620f1178f3837d5178421292",
      },
    "onboard/runtime/assets/external-skills/stable/skills/domain-modeling/ADR-FORMAT.md":
      {
        owner: "mattpocock-skills",
        license: "MIT",
        sha256:
          "76f8be226ec34c6dbc298f6cdecade75f012b30001ff13cf0ca3a620761656b4",
      },
    "onboard/runtime/assets/external-skills/stable/skills/domain-modeling/GLOSSARY-FORMAT.md":
      {
        owner: "mattpocock-skills",
        license: "MIT",
        sha256:
          "479bb4d9cae0ef5cca8fa23ffb5ed5b1b93b41490878315551ceb0c727146cb6",
      },
    "onboard/runtime/assets/external-skills/stable/skills/domain-modeling/SKILL.md":
      {
        owner: "mattpocock-skills",
        license: "MIT",
        sha256:
          "d0ad21ef16c6d77ef309b24916c4a0fa38f54fed61b9ec07d31e6f26ac967092",
      },
    "onboard/runtime/assets/external-skills/stable/skills/grill-me/SKILL.md": {
      owner: "mattpocock-skills",
      license: "MIT",
      sha256:
        "23b80bb24750f5c513dd6328184066af68dd8c02faf7b31571523b898710d8ea",
    },
    "onboard/runtime/assets/external-skills/stable/skills/grill-with-docs/SKILL.md":
      {
        owner: "mattpocock-skills",
        license: "MIT",
        sha256:
          "ba6ce77291125459a62222a559b04c40de3a2268767ed70a1cd5a4b24e114ed9",
      },
    "onboard/runtime/assets/external-skills/stable/skills/grilling/SKILL.md": {
      owner: "mattpocock-skills",
      license: "MIT",
      sha256:
        "f0596f6b01bf15857a2f237f1243cb70e38663d6bf44f13955c83fb0263ca5bb",
    },
    "onboard/runtime/assets/external-skills/stable/skills/handoff/SKILL.md": {
      owner: "mattpocock-skills",
      license: "MIT",
      sha256:
        "c03a9e1f0200943e38ec59474a49d0ea1f45cf1f58da005c10a4110dd57d0e33",
    },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/adapt.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "ea9dfb9576f5f6566d488e3f2b9b3770e974e2b4b05d6e69724898f1e16845dd",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/adapt.native.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "acbeecbcbf6558d438ed4aec6b85027d72587bf181b8ae12d4dfbe8dce62e9a5",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/android.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "43780abcf10ac12a569d98001ae38af2b337727a0f7ce66268246ac1d54b5d34",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/animate.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "b467d90181135f8cc59fec6a412ddcdea6d36606afdac8ca032cbfe61651301a",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/audit.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "43b2f27358eb793bcccec84727ecfa42dcc06ca688af1b125b95edf3b4c55aac",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/audit.native.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "6c32b6c349d3b5e2420a80f3bcbc7561083513908e90095efb41f0ad766c9e84",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/bolder.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "7c8a1bc801a49c2c2e51765bb663d5b8bc5b3cd0021876844a5ded9e07c780cc",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/clarify.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "6c382f8283756e8a693d832b750f7e4cbff1ca5bdcc3825b2b4ef4da9f21876a",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/colorize.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "d1fbd55074abb2251bdaa03749d34acc42c38e46e47549f18f5848df57d43c42",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/component-review.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "7780461422046ea2d7ae8b62558cbcb2a32a3c8160af8f1cb16f3c434abc00bc",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/craft-floor.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "bec99599dca08d32171311d750fbeb665e50bdf4d6ef28298623f7881b4a8cd0",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/craft.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "9205e222bc6565b37fb504ceec93233c2d2a456802b69d16e6b1c44723907c4c",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/critique-rubric.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "ba070404e3f61c62b40c25a5d096b803825408de12a0fbb559b1587c89692866",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/critique.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "d1f23ff70a030ff55d839ec829e7cb551e0e7d5dfd1f394e2dd210c40f6b543a",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/degraded/asset-producer.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "d9e6cf59768bd442c43cd5e06823928ba8b9cc72b1fd19c86ccd80765549d119",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/degraded/documenter.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "5a175082e1357b20cbf25c965e18b520700aa441d9fdb76757cc43fc590b9305",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/degraded/finish-reviewer.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "905e318d3664baae7ac01afa8d52446e8e9aff92ed549a582cd71f6569411ae9",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/degraded/manual-edit-applier.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "b154f8c87b6b9fb824ccb37691acf2e08f8aab5e554317736d11089b169fe179",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/degraded/motion-reviewer.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "363003cd992724abdec08c30d54e79e33829d1938b5f875a7770be98d15e043f",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/delight.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "56500b1f9d2fcec8324d7f448d813048b5831a46d3feeb1055bd3eb17ec3660f",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/distill.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "a5702d46b5a17a38c555044439c2e76585848ee8c5a74b8470fa5de06aaa03f8",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/doctor.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "7a2a50c7006e69bf392ea8614b09343aad1ab76896007d13513853cedea87011",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/document.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "128e9c4aa7fe727d0472c9911a55caea70f0d31419fd6a6d33f4558abef62992",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/extract.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "29044a3df6598786b2f9023af89aa6683b9745b7cd9a0c89386da2d0e50e0166",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/generate.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "131969d6ce85d169cdc0f389b8fd990b8615b3c9a799d9c8b9b34f547be36966",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/harden.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "98244db22d907a134cac0c94ffb829ba480ba61cfac67ae155ac2f46444da7c9",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/init.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "3c1796752131a680d6dc8ab4a19daca5b6b860057f071c07f6b73af1891212bc",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/ios.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "40c87038b5f75147a5952a96237acf312a327bf70c1bcd8e0a5f064625ae9668",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/layout.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "1d6d2658482b7e2df0c4d27b1b29c5195f0803b402278b96590598f4d3e57aa7",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/live-setup.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "fceb33b230981ccde3b65fbf56d25b9d7e01add2a94a2d1d66999c8f82a8802c",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/live.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "747b014dcddc1b5c425b59595493bb302bd4ed513e4c4f71235988d6f2eff022",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/mode-operate.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "7a52dd7a94ee75f6ae89542c86a1b6e1d306812b16e0d9dbf12d4acad44d148b",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/mode-persuade.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "21e78c8a77badb3f83290cd4577ed3b24bd4dd3b57136d7da75733d4f3ee9ac0",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/mode-read.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "a569989e6a3d6453b4c45e9474e162a15cc54e11732ac6baa7990a6e7cccc0b5",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/new-work-comp.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "d1b29ced49d59cbf01986fed1e9e9dd5e5a3eb47a7e5b24051c270cb7749ff67",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/new-work-world.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "eaadf23c79c979094ff4535aab92c0598bb2f216a42045fe5823a7a4d9e9cfd3",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/new-work.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "12fe90b88a3cef55de871e218a0fd2828298a6b8b9b66d4d037be9264a10f5a3",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/onboard.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "9fa9e5cd55b00cc17ddf0d8053b8f238ad833d0d4527933257d9f1622833c8de",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/operate.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "66db3c97508195074f8dbaee1bf964dc69424c99d3d0ac2b65bc8ceac966e37f",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/optimize.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "7ecc07226fa99b198eba37ea57f3c3e2465a80cc65093f0098dc888f7ee27273",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/overdrive.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "3dcde0d10ba7098b8fc10557663ec10af3505d72cb78282e9a9168ade0ef1009",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/polish.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "fb3803c221e12829551a48660e03df8282467ed02e733f18e44a612ef7aa50a0",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/quieter.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "51592b206ae91048701d221391a1ecd9011c6a103ecf8f2c29d7c0896198ecf5",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/region-map.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "5c0d1dca9ab72c3ae4a0ea728d6acecf8af980a5b7defa1c7a3924992b62f69a",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/routing.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "6173b2b8c5a36d9768ee40178bc93a97b66a6d07791d90f213ad026c28d112a2",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/shape.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "e037e5165c316255fde107dadfbdd34aaf9064941c751a066bf57014d48e2317",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/typeset.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "9f1ba0efbe234b905f11b30bcd71249b007dd26c4669ce5f1accf91df7d3646b",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/reference/visualize.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "5e8841aa74622ca939e95ccf004080a7f588229bc83ce0adf2c53a7f7c423ae8",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/scripts/command-metadata.json":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "c6dcbeed7f13152205ca022c8f24d08683770835083f0a7325261c1c2d5f215c",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/scripts/data/font-index-failures.json":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "835f19a0a3812f3652dd6979a2ce5597f654fd01f26e1b420b92d5f42b997ce4",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/scripts/data/font-index.json":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "47edbdfaf27073c47033d1ac7dfee881be49e2dcbda7671d1157300481dde6da",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/scripts/engine-checksums.txt":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "0f62be98c57525e90bf2775264b24c0fb2d672359c44b904893b1aed03df0a6e",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/scripts/live-browser-dom.js":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "4b379aff87ce0f485008a2b6a0dc711d00a869f5cf0ec2459279d6364fbf0c9e",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/scripts/live-browser-ignores.js":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "ba8905ab865fde5162e34fc17eb80eba26cc990b319b14a6eed6ca89fd491897",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/scripts/live-browser-session.js":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "e042339a54d4521fc47555b602013ed5b51410ec9d7d8878d99a526f5f237f68",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/scripts/live-browser.js":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "32d7e87a6ed29afa8a46a08e086268ad20894ba9f838cf4da6fa9b1aa71b6a8b",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/scripts/modern-screenshot.umd.js":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "bb36665889124a0b6e15f16045265737449c3bdcf2712cdb08af3cfa01563e2b",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/scripts/VERSION":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "a7f94bf3ea19f1e365fe391914734285127f1cd84e2bdfc74c244d81774910b6",
      },
    "onboard/runtime/assets/external-skills/stable/skills/impeccable/SKILL.md":
      {
        owner: "impeccable",
        license: "Apache-2.0",
        sha256:
          "f89ec0cdaec4de6013de77527e142714bc1b81ad4899dbe4b759f2289f71c36e",
      },
    "onboard/runtime/assets/external-skills/stable/skills/ponytail-audit/SKILL.md":
      {
        owner: "ponytail",
        license: "MIT",
        sha256:
          "8ce90339bdbb7d2908b1a7a3708db18217fbc36d25164d478ff6b684935fbe17",
      },
    "onboard/runtime/assets/external-skills/stable/skills/shadcn/assets/shadcn-small.png":
      {
        owner: "shadcn-ui",
        license: "MIT",
        sha256:
          "0ecc62d682727f68fc4937eed19960c706714fa084d44f63028d611ae02bf3d7",
      },
    "onboard/runtime/assets/external-skills/stable/skills/shadcn/assets/shadcn.png":
      {
        owner: "shadcn-ui",
        license: "MIT",
        sha256:
          "7d60ad6fec4d89a0d44ba5a3c9283d2fea0047af5467f9227040e20d927d39b7",
      },
    "onboard/runtime/assets/external-skills/stable/skills/shadcn/assets/showcase/color-pair.tsx":
      {
        owner: "shadcn-ui",
        license: "MIT",
        sha256:
          "6028f0b677912216822fdaf76ae6b8863c429916ed4a9626b73f4de4506f8ee4",
      },
    "onboard/runtime/assets/external-skills/stable/skills/shadcn/assets/showcase/preview-states.css":
      {
        owner: "shadcn-ui",
        license: "MIT",
        sha256:
          "8d9e3cec24dd01b11c5ba12196d0376a131797d9ad247ea624e66eb8bbf61b0e",
      },
    "onboard/runtime/assets/external-skills/stable/skills/shadcn/assets/showcase/state-matrix.tsx":
      {
        owner: "shadcn-ui",
        license: "MIT",
        sha256:
          "07794119fe05ff735358b3f8ca30a8297617ab64dfb3901dce4d89fe5f443458",
      },
    "onboard/runtime/assets/external-skills/stable/skills/shadcn/cli.md": {
      owner: "shadcn-ui",
      license: "MIT",
      sha256:
        "f774a3521897a62536a9865da7b48e8e5d9bbb0a2c7699c410bce727411cabec",
    },
    "onboard/runtime/assets/external-skills/stable/skills/shadcn/customization.md":
      {
        owner: "shadcn-ui",
        license: "MIT",
        sha256:
          "a19e81c78843df255e85755e52659268d793845add845b34ad8091f62bff3af9",
      },
    "onboard/runtime/assets/external-skills/stable/skills/shadcn/design-system-page.md":
      {
        owner: "shadcn-ui",
        license: "MIT",
        sha256:
          "c541d661af159548744be3e27f79e7da710ab83f9afd448a4346f7ff1531d328",
      },
    "onboard/runtime/assets/external-skills/stable/skills/shadcn/design-system.md":
      {
        owner: "shadcn-ui",
        license: "MIT",
        sha256:
          "24dad0d9818bea251d7e20e48ae537c2ee42847feccf3f08c025167acec3a619",
      },
    "onboard/runtime/assets/external-skills/stable/skills/shadcn/evals/evals.json":
      {
        owner: "shadcn-ui",
        license: "MIT",
        sha256:
          "28800b5805110c478b354796b664b6962ce1c5c4c53e4a850f7472850222f603",
      },
    "onboard/runtime/assets/external-skills/stable/skills/shadcn/registry.md": {
      owner: "shadcn-ui",
      license: "MIT",
      sha256:
        "4f239be36bd2b58e17047db1ca80ab7da00e15a8b73242e5e4d50d113c4caa05",
    },
    "onboard/runtime/assets/external-skills/stable/skills/shadcn/rules/base-vs-radix.md":
      {
        owner: "shadcn-ui",
        license: "MIT",
        sha256:
          "df2753285e78ae87a7495c9b0904f0af6a349c768daa87a86d77bb9312665129",
      },
    "onboard/runtime/assets/external-skills/stable/skills/shadcn/rules/chat.md":
      {
        owner: "shadcn-ui",
        license: "MIT",
        sha256:
          "4b4610d487ddc9751f3cfe0c554a06560ac723fcc2460abad77a1d3c7c9a4b95",
      },
    "onboard/runtime/assets/external-skills/stable/skills/shadcn/rules/composition.md":
      {
        owner: "shadcn-ui",
        license: "MIT",
        sha256:
          "6996d0c1953382579aa0427ceb6b1812e45401f601fe9203c0074e9360607507",
      },
    "onboard/runtime/assets/external-skills/stable/skills/shadcn/rules/forms.md":
      {
        owner: "shadcn-ui",
        license: "MIT",
        sha256:
          "29593e14381e34626f8e0e9c15c59f3394b92a0623af6a6ec94585400123853c",
      },
    "onboard/runtime/assets/external-skills/stable/skills/shadcn/rules/icons.md":
      {
        owner: "shadcn-ui",
        license: "MIT",
        sha256:
          "d4a58266648872d9ee07d0c2368843a1cb88b8253b7f528dd7bda9d68b6c2535",
      },
    "onboard/runtime/assets/external-skills/stable/skills/shadcn/rules/styling.md":
      {
        owner: "shadcn-ui",
        license: "MIT",
        sha256:
          "f88fbd72dff862805b786dc7d7e4c74c83030fc278c5b97c993e4e665001798c",
      },
    "onboard/runtime/assets/external-skills/stable/skills/shadcn/rules/ui-sdk.md":
      {
        owner: "shadcn-ui",
        license: "MIT",
        sha256:
          "acc2bf0736365ae8fed880d1113efbd99ee40c0992124054405f3e29b17f51df",
      },
    "onboard/runtime/assets/external-skills/stable/skills/shadcn/scripts/showcase-coverage.mjs":
      {
        owner: "shadcn-ui",
        license: "MIT",
        sha256:
          "fb593e0806414d23b51354a46881f0b2873afc226bda0926a22f83cbd60af2fa",
      },
    "onboard/runtime/assets/external-skills/stable/skills/shadcn/SKILL.md": {
      owner: "shadcn-ui",
      license: "MIT",
      sha256:
        "b58cd1b379dc54a339fd7a02a932d9ac0944dfea779d8bdfdf69344e96092e4b",
    },
    "onboard/runtime/assets/external-skills/stable/skills/tdd/mocking.md": {
      owner: "mattpocock-skills",
      license: "MIT",
      sha256:
        "3ceb807fdf4a47d6a93d4d9a891e5ba6d362a6247bd08adc451feebfc17361ef",
    },
    "onboard/runtime/assets/external-skills/stable/skills/tdd/SKILL.md": {
      owner: "mattpocock-skills",
      license: "MIT",
      sha256:
        "5505d25bbaa8fc14a79e4d20163936958992a2995b7f1dd1d6197edc9ed722e0",
    },
    "onboard/runtime/assets/external-skills/stable/skills/tdd/tests.md": {
      owner: "mattpocock-skills",
      license: "MIT",
      sha256:
        "859f9e592c188fda4fc7277dd180e4ce9c7a2e13f6efe1f6f29eccc9d28c106a",
    },
    "onboard/runtime/assets/external-skills/stable/skills/to-spec/SKILL.md": {
      owner: "mattpocock-skills",
      license: "MIT",
      sha256:
        "50abc36b98752a57beae69f81bfe09075658a0432c1d90f353ee0a6416ea35f3",
    },
    "onboard/runtime/assets/external-skills/stable/skills/to-tickets/SKILL.md":
      {
        owner: "mattpocock-skills",
        license: "MIT",
        sha256:
          "6cd757365d618c2aa1bf7196cf64da359522b7de2f54ac43574d73745ab02f95",
      },
    "onboard/runtime/assets/external-skills/stable/skills/writing-for-agents/SKILL-MECHANICS.md":
      {
        owner: "mattpocock-skills",
        license: "MIT",
        sha256:
          "c768e6307c7c10728c401c213f2c4ba71c542127eeb7ad2956aabd15a0fa0059",
      },
    "onboard/runtime/assets/external-skills/stable/skills/writing-for-agents/SKILL.md":
      {
        owner: "mattpocock-skills",
        license: "MIT",
        sha256:
          "2797cd0751e18875b68076a8c24eec03d575e2763a71d062eba691843a6b9b7a",
      },
    "onboard/runtime/assets/external-skills/stable/THIRD_PARTY_NOTICES.md": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/assets/migration-legacy-ownership.json": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/assets/migration-local-ignore.txt": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/assets/migration-paused-agents.txt": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/assets/retired-skill-fingerprints.json": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/assets/routing-approval.pub": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/assets/runtime-lineage.json": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/assets/runtime-lineage.pub": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/catalog.json": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/catalog.schema.json": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/examples/catalog.minimal.json": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/LICENSE": {
      owner: "first-party",
      license: "Apache-2.0",
      sha256:
        "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
    },
    "onboard/runtime/NOTICE": {
      owner: "first-party",
      license: "Apache-2.0",
      sha256:
        "bef46e91b9e62d9d003966be5823f2dfb6ff445aa980e55a0e97e8e8b6615aee",
    },
    "onboard/runtime/onboard-contracts.schema.json": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/requirements.txt": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/apply_external_overlays.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/onboard_arguments.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/onboard_contracts.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/onboard.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/sbtd_backup_retention.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/sbtd_cleanup_legacy.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/sbtd_cleanup_targets.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/sbtd_cleanup_upgrade.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/sbtd_deployment_smoke.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/sbtd_deployment.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/sbtd_external_notices.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/sbtd_global_agents.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/sbtd_handoff.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/sbtd_identity.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/sbtd_installer_omp.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/sbtd_language_tooling.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/sbtd_launcher_retirement.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/sbtd_migration_files.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/sbtd_migration_legacy.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/sbtd_migration_plan.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/sbtd_migration_verify.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/sbtd_migration.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/sbtd_omp_sources.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/sbtd_onboard_retirement.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/sbtd_probe_links.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/sbtd_project.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/sbtd_reconciliation.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/sbtd_recovery.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/sbtd_retirement_paths.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/sbtd_retirement_permissions.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/sbtd_retirement.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/sbtd_skill_layout.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/sbtd_task_document.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/sbtd_task_routing.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/sbtd_task_state.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/sbtd_task_sync.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/sbtd_trellis_uninstall.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/sbtd_upgrade_cli.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/sbtd_upgrade_hosts.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/sbtd_upgrade_inventory.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/sbtd_upgrade_paths.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/sbtd_upgrade.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/scripts/sbtd_windows_cleanup_tree.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/SKILL.md": { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/agents/AGENTS.global.md": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/agents/AGENTS.project.md": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/project/gitignore.template": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/book-ddd-distilled-modeling/LICENSE": {
      owner: "first-party",
      license: "Apache-2.0",
      sha256:
        "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
    },
    "onboard/runtime/templates/skills/book-ddd-distilled-modeling/NOTICE": {
      owner: "first-party",
      license: "Apache-2.0",
      sha256:
        "8eba762aba6bfaea156420944c443c487ed36ea2471099f42dd834121f9545e4",
    },
    "onboard/runtime/templates/skills/book-ddd-distilled-modeling/SKILL.md": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/book-ddia-data-design/LICENSE": {
      owner: "first-party",
      license: "Apache-2.0",
      sha256:
        "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
    },
    "onboard/runtime/templates/skills/book-ddia-data-design/NOTICE": {
      owner: "first-party",
      license: "Apache-2.0",
      sha256:
        "8eba762aba6bfaea156420944c443c487ed36ea2471099f42dd834121f9545e4",
    },
    "onboard/runtime/templates/skills/book-ddia-data-design/SKILL.md": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/book-legacy-change-safety/LICENSE": {
      owner: "first-party",
      license: "Apache-2.0",
      sha256:
        "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
    },
    "onboard/runtime/templates/skills/book-legacy-change-safety/NOTICE": {
      owner: "first-party",
      license: "Apache-2.0",
      sha256:
        "8eba762aba6bfaea156420944c443c487ed36ea2471099f42dd834121f9545e4",
    },
    "onboard/runtime/templates/skills/book-legacy-change-safety/SKILL.md": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/book-refactoring-pass/LICENSE": {
      owner: "first-party",
      license: "Apache-2.0",
      sha256:
        "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
    },
    "onboard/runtime/templates/skills/book-refactoring-pass/NOTICE": {
      owner: "first-party",
      license: "Apache-2.0",
      sha256:
        "8eba762aba6bfaea156420944c443c487ed36ea2471099f42dd834121f9545e4",
    },
    "onboard/runtime/templates/skills/book-refactoring-pass/SKILL.md": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/book-release-readiness/LICENSE": {
      owner: "first-party",
      license: "Apache-2.0",
      sha256:
        "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
    },
    "onboard/runtime/templates/skills/book-release-readiness/NOTICE": {
      owner: "first-party",
      license: "Apache-2.0",
      sha256:
        "8eba762aba6bfaea156420944c443c487ed36ea2471099f42dd834121f9545e4",
    },
    "onboard/runtime/templates/skills/book-release-readiness/SKILL.md": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/gherkin-bdd/LICENSE": {
      owner: "first-party",
      license: "Apache-2.0",
      sha256:
        "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
    },
    "onboard/runtime/templates/skills/gherkin-bdd/NOTICE": {
      owner: "first-party",
      license: "Apache-2.0",
      sha256:
        "8eba762aba6bfaea156420944c443c487ed36ea2471099f42dd834121f9545e4",
    },
    "onboard/runtime/templates/skills/gherkin-bdd/references/ingest.md": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/gherkin-bdd/references/language.md": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/gherkin-bdd/references/scenarios.md": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/gherkin-bdd/references/sync.md": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/gherkin-bdd/SKILL.md": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/home/assets/templates/AGENTS.home.md.template":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/home/assets/templates/CLAUDE.home.md.template":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/home/assets/templates/repo-group.md.template":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/home/LICENSE": {
      owner: "first-party",
      license: "Apache-2.0",
      sha256:
        "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
    },
    "onboard/runtime/templates/skills/home/NOTICE": {
      owner: "first-party",
      license: "Apache-2.0",
      sha256:
        "8eba762aba6bfaea156420944c443c487ed36ea2471099f42dd834121f9545e4",
    },
    "onboard/runtime/templates/skills/home/references/home-repo-spec.md": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/home/references/local-overrides.schema.json":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/home/references/manifest.schema.json": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/home/scripts/home_repo.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/home/SKILL.md": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/knowledge-base-integration/LICENSE": {
      owner: "first-party",
      license: "Apache-2.0",
      sha256:
        "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
    },
    "onboard/runtime/templates/skills/knowledge-base-integration/NOTICE": {
      owner: "first-party",
      license: "Apache-2.0",
      sha256:
        "8eba762aba6bfaea156420944c443c487ed36ea2471099f42dd834121f9545e4",
    },
    "onboard/runtime/templates/skills/knowledge-base-integration/references/artifact-manifest.schema.json":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/knowledge-base-integration/references/deployment-manifest.example.yaml":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/knowledge-base-integration/references/deployment-manifest.schema.json":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/knowledge-base-integration/references/evidence-decision.schema.json":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/knowledge-base-integration/references/metrics.schema.json":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/knowledge-base-integration/references/product.example.yaml":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/knowledge-base-integration/references/product.schema.json":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/knowledge-base-integration/references/revision-set.schema.json":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/knowledge-base-integration/references/runner-job.schema.json":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/knowledge-base-integration/references/runner-result.schema.json":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/knowledge-base-integration/references/runtime-contract.md":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/knowledge-base-integration/references/workspace.local.example.yaml":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/knowledge-base-integration/references/workspace.schema.json":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/knowledge-base-integration/requirements.txt":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/knowledge-base-integration/scripts/knowledge_base_p1.py":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/knowledge-base-integration/SKILL.md": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/lessons-record/LICENSE": {
      owner: "first-party",
      license: "Apache-2.0",
      sha256:
        "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
    },
    "onboard/runtime/templates/skills/lessons-record/NOTICE": {
      owner: "first-party",
      license: "Apache-2.0",
      sha256:
        "8eba762aba6bfaea156420944c443c487ed36ea2471099f42dd834121f9545e4",
    },
    "onboard/runtime/templates/skills/lessons-record/references/identity-migration.md":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/lessons-record/SKILL.md": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/maestro-mobile-e2e/LICENSE": {
      owner: "first-party",
      license: "Apache-2.0",
      sha256:
        "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
    },
    "onboard/runtime/templates/skills/maestro-mobile-e2e/NOTICE": {
      owner: "first-party",
      license: "Apache-2.0",
      sha256:
        "8eba762aba6bfaea156420944c443c487ed36ea2471099f42dd834121f9545e4",
    },
    "onboard/runtime/templates/skills/maestro-mobile-e2e/references/flow-assets.md":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/maestro-mobile-e2e/references/ios-real-device-setup.md":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/maestro-mobile-e2e/references/lessons-index.md":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/maestro-mobile-e2e/references/report-contract.md":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/maestro-mobile-e2e/SKILL.md": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/project-validation/LICENSE": {
      owner: "first-party",
      license: "Apache-2.0",
      sha256:
        "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
    },
    "onboard/runtime/templates/skills/project-validation/NOTICE": {
      owner: "first-party",
      license: "Apache-2.0",
      sha256:
        "8eba762aba6bfaea156420944c443c487ed36ea2471099f42dd834121f9545e4",
    },
    "onboard/runtime/templates/skills/project-validation/references/language-commands.md":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/project-validation/references/run-summary.zh-CN.md.template":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/project-validation/references/test-reports.md":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/project-validation/references/testing-gates.md":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/project-validation/references/validation-evidence-contract.md":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/project-validation/references/validation-evidence.schema.json":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/project-validation/references/validation-evidence.v2.schema.json":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/project-validation/requirements.txt": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/project-validation/scripts/run_validation.py":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/project-validation/scripts/validate_validation_evidence.py":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/project-validation/SKILL.md": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/sbtd-task/LICENSE": {
      owner: "first-party",
      license: "Apache-2.0",
      sha256:
        "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
    },
    "onboard/runtime/templates/skills/sbtd-task/NOTICE": {
      owner: "first-party",
      license: "Apache-2.0",
      sha256:
        "8eba762aba6bfaea156420944c443c487ed36ea2471099f42dd834121f9545e4",
    },
    "onboard/runtime/templates/skills/sbtd-task/references/handoff.md": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/sbtd-task/references/methods.md": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/sbtd-task/references/presentation.md": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/sbtd-task/references/state.md": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/sbtd-task/references/strict.md": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/sbtd-task/references/task-data.schema.json":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/sbtd-task/references/tooling.md": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/sbtd-task/SKILL.md": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/seo-geo/examples/opc-skills-case-study.md":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/seo-geo/LICENSE": {
      owner: "first-party",
      license: "Apache-2.0",
      sha256:
        "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
    },
    "onboard/runtime/templates/skills/seo-geo/NOTICE": {
      owner: "first-party",
      license: "Apache-2.0",
      sha256:
        "7319148414e7fc5de4971c2d32f882070dd5d4dc9099a7300592b55dd2f5198b",
    },
    "onboard/runtime/templates/skills/seo-geo/references/commands.md": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/seo-geo/references/geo-research.md": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/seo-geo/references/google-docs-summary.md":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/seo-geo/references/platform-algorithms.md":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/seo-geo/references/platforms.md": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/seo-geo/references/schema-templates.md": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/seo-geo/references/seo-checklist.md": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/seo-geo/references/static-templates.md": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/seo-geo/references/tools-and-apis.md": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/seo-geo/scripts/autocomplete_ideas.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/seo-geo/scripts/backlinks.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/seo-geo/scripts/competitor_gap.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/seo-geo/scripts/credential.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/seo-geo/scripts/dataforseo_api.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/seo-geo/scripts/domain_overview.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/seo-geo/scripts/keyword_research.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/seo-geo/scripts/related_keywords.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/seo-geo/scripts/seo_audit.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/seo-geo/scripts/serp_analysis.py": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/seo-geo/SKILL.md": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/templates/skills/web-ui-autotest-generator/assets/templates/auth-fixture.ts.template":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/web-ui-autotest-generator/assets/templates/github-actions-e2e.yml.template":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/web-ui-autotest-generator/assets/templates/package-scripts.json.template":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/web-ui-autotest-generator/assets/templates/page-object.ts.template":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/web-ui-autotest-generator/assets/templates/page-spec.ts.template":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/web-ui-autotest-generator/assets/templates/playwright.config.ts.template":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/web-ui-autotest-generator/assets/templates/summary.zh-CN.md.template":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/web-ui-autotest-generator/gitignore.template":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/web-ui-autotest-generator/LICENSE": {
      owner: "first-party",
      license: "Apache-2.0",
      sha256:
        "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
    },
    "onboard/runtime/templates/skills/web-ui-autotest-generator/NOTICE": {
      owner: "first-party",
      license: "Apache-2.0",
      sha256:
        "8eba762aba6bfaea156420944c443c487ed36ea2471099f42dd834121f9545e4",
    },
    "onboard/runtime/templates/skills/web-ui-autotest-generator/references/coverage-rubric.md":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/web-ui-autotest-generator/references/output-contract.md":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/web-ui-autotest-generator/scripts/analyze_failures.py":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/web-ui-autotest-generator/scripts/audit_selectors.py":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/web-ui-autotest-generator/scripts/check_coverage.py":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/web-ui-autotest-generator/scripts/generate_manifest.py":
      { owner: "first-party", license: "Apache-2.0" },
    "onboard/runtime/templates/skills/web-ui-autotest-generator/SKILL.md": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "onboard/runtime/upgrade.schema.json": {
      owner: "first-party",
      license: "Apache-2.0",
    },
    "THIRD_PARTY_NOTICES.md": { owner: "first-party", license: "Apache-2.0" },
  },
  overlayPaths: [
    "AGENTS.global.md",
    "AGENTS.project-root.md",
    "onboard/runtime/catalog.json",
    "onboard/runtime/catalog.schema.json",
    "onboard/runtime/SKILL.md",
    "onboard/runtime/templates/project/gitignore.template",
    "onboard/runtime/templates/skills/gherkin-bdd/references/sync.md",
    "onboard/runtime/templates/skills/seo-geo/examples/opc-skills-case-study.md",
    "onboard/runtime/templates/skills/seo-geo/references/schema-templates.md",
  ],
  ledger: {
    schemaVersion: 1,
    repositories: {
      "mattpocock-skills": {
        url: "https://github.com/mattpocock/skills.git",
        revision: "de544d8daf3a6da0c6e55fee8b0c136bef0b1b8e",
        license: "MIT",
        upstreamBaseTag: "v1.3.2",
        syncedAt: "2026-12-11",
        licenseFiles: [
          {
            source: "LICENSE",
            stablePath: "licenses/mattpocock-skills-LICENSE",
          },
        ],
      },
      impeccable: {
        url: "https://github.com/pbakaus/impeccable.git",
        revision: "bc91dceb9443dfa14e8c2f4b1e50cfeb30a8d382",
        license: "Apache-2.0",
        upstreamBaseTag: "skill-v4.13.8",
        syncedAt: "2026-12-11",
        licenseFiles: [
          {
            source: "LICENSE",
            stablePath: "licenses/impeccable-LICENSE",
          },
          {
            source: "NOTICE.md",
            stablePath: "licenses/impeccable-NOTICE.md",
          },
        ],
      },
      "shadcn-ui": {
        url: "https://github.com/shadcn-ui/ui.git",
        revision: "c666d3cf934de461faf5ebfb24717cf06ab3bbd5",
        license: "MIT",
        upstreamBaseTag: "shadcn@4.24.1",
        syncedAt: "2026-12-11",
        licenseFiles: [
          {
            source: "LICENSE.md",
            stablePath: "licenses/shadcn-ui-LICENSE.md",
          },
        ],
      },
      ponytail: {
        url: "https://github.com/DietrichGebert/ponytail.git",
        revision: "14f133a35df6c6e629faaec19135c0aa79d05665",
        license: "MIT",
        upstreamBaseTag: "v5.3.3",
        syncedAt: "2026-12-11",
        licenseFiles: [
          {
            source: "LICENSE",
            stablePath: "licenses/ponytail-LICENSE",
          },
        ],
      },
    },
    skills: {
      "diagnosing-bugs": {
        repository: "mattpocock-skills",
        sourceSubpath: "skills/engineering/diagnosing-bugs",
        stablePath: "skills/diagnosing-bugs",
        treeSha256:
          "c6aad93451994c956dc4faca593b5ad4852e350e05c94e792c5c1f33d1d15972",
        upstreamTreeSha256:
          "d4e28933e6a142aebfb6923e97a38988dde07e43fc32c679398f1af4ca0fc3c7",
        overlayId: "diagnosing-bugs.v1",
      },
      tdd: {
        repository: "mattpocock-skills",
        sourceSubpath: "skills/engineering/tdd",
        stablePath: "skills/tdd",
        treeSha256:
          "965fe6c1d497acf7c5bdfbf295750911e8b76d35cb940177d067de905d572fba",
        upstreamTreeSha256:
          "bb489703746482dfa35d42352e71c582a600cc1d263bd912c8cd3f3bbaf95358",
        overlayId: "tdd.v1",
      },
      "grill-me": {
        repository: "mattpocock-skills",
        sourceSubpath: "skills/productivity/grill-me",
        stablePath: "skills/grill-me",
        treeSha256:
          "4e7ecff1168bbfea9224fe8e5d5c8eef0436362075a8a27cf064b70f0440f6e5",
        upstreamTreeSha256:
          "1d7b1f48eb68647a94058d75d80902c351adb013a93bdb98c1218fffb2896bc3",
        overlayId: "grill-me.v1",
      },
      "grill-with-docs": {
        repository: "mattpocock-skills",
        sourceSubpath: "skills/engineering/grill-with-docs",
        stablePath: "skills/grill-with-docs",
        treeSha256:
          "679f0691b760a97f6bd369bf3f6676199b78c2c2d2dbe9c7e26c1324be74a1fb",
        upstreamTreeSha256:
          "04ba6a6139df57e6a011eb79311212fa5f3dc47ec6177845d1defea19c68bb60",
        overlayId: "grill-with-docs.v1",
      },
      grilling: {
        repository: "mattpocock-skills",
        sourceSubpath: "skills/productivity/grilling",
        stablePath: "skills/grilling",
        treeSha256:
          "3b0a2e8299606f028283f3a701854ebf0d925b9d58984aa7dab5a1d40458af56",
        upstreamTreeSha256:
          "693e30fe438876c09a3fbba09701b3b6dc62aed6a0c8b65661ef6aef60c0a3ef",
        overlayId: "grilling.v1",
      },
      "domain-modeling": {
        repository: "mattpocock-skills",
        sourceSubpath: "skills/engineering/domain-modeling",
        stablePath: "skills/domain-modeling",
        treeSha256:
          "b753bd7880c6dc68a9e67577fdb4d90b88d88df08b2ce915b0171fb9e4d1daf9",
        upstreamTreeSha256:
          "bd0b035f3da9ef89e36a69ccf8e6421b8aab7d5c55b8a2aec37805c6161a27aa",
        overlayId: "domain-modeling.v1",
      },
      "codebase-design": {
        repository: "mattpocock-skills",
        sourceSubpath: "skills/engineering/codebase-design",
        stablePath: "skills/codebase-design",
        treeSha256:
          "b9703215f35f6132582764f0114a569af9aeaee439e17be5966dc18a35e75693",
        upstreamTreeSha256:
          "5c0afe7f4a973e359b43b3b0fe56ec5bc64d7e09e3b709f9c539324c66a51760",
        overlayId: "codebase-design.v1",
      },
      handoff: {
        repository: "mattpocock-skills",
        sourceSubpath: "skills/productivity/handoff",
        stablePath: "skills/handoff",
        treeSha256:
          "4afbfc883da8fd0ac2092c2e4e7bc111b0f7f893f2b06c7eb9886b859e9b5cac",
        upstreamTreeSha256:
          "f4393e32d056af72b0f93d0ba37168617a99df2109430f87abfb60c68b1f9ef8",
        overlayId: "handoff.v1",
      },
      "writing-for-agents": {
        repository: "mattpocock-skills",
        sourceSubpath: "skills/productivity/writing-for-agents",
        stablePath: "skills/writing-for-agents",
        treeSha256:
          "d8b16f721bacbab3f94b0c9dc8cc946cb40541bb5910215602e856f5d8d98fce",
        upstreamTreeSha256:
          "4ea87a30fea2e91ac4a24fb3f0aa2a2ba3bc5273634fb573cfdb254781f34713",
        overlayId: "writing-for-agents.v1",
      },
      "to-spec": {
        repository: "mattpocock-skills",
        sourceSubpath: "skills/engineering/to-spec",
        stablePath: "skills/to-spec",
        treeSha256:
          "8f5e333a6d2a5ccb3e1001a57eb32d23b65bd2d422903ad7a10942cc21d43d91",
        upstreamTreeSha256:
          "b913e4b0bdffff43ea38fc6874d238663039eb8ab73755fc300a541df877d1a9",
        overlayId: "to-spec.v1",
      },
      "to-tickets": {
        repository: "mattpocock-skills",
        sourceSubpath: "skills/engineering/to-tickets",
        stablePath: "skills/to-tickets",
        treeSha256:
          "19fc429117ea3a13c6c97024ff7b7fc961828ed714d9b0fea66daac7ef3c471c",
        upstreamTreeSha256:
          "51b47f12355703718b01d40f0c9ffa04d2dc471a967f8da8056bcd5cbae79ee4",
        overlayId: "to-tickets.v1",
      },
      impeccable: {
        repository: "impeccable",
        sourceSubpath: "plugin/skills/impeccable",
        stablePath: "skills/impeccable",
        treeSha256:
          "fd17e97b3be89640c6ec9775ba7d9d8aa326d5b5f84f9797c687eeefa07a012d",
        upstreamTreeSha256:
          "db8f041fdf37fd521229b386bc43ef217aac5a53db5b8fada5fa1f5cf00b695c",
        overlayId: "impeccable.v1",
      },
      shadcn: {
        repository: "shadcn-ui",
        sourceSubpath: "skills/shadcn",
        stablePath: "skills/shadcn",
        treeSha256:
          "b90d9c714f9ae04fafb3f62dbfb5698491185b0a27b1aba8410984e424a07df1",
        upstreamTreeSha256:
          "fa2948b57a56cca2931df21d0b3d3498bb42e68afa1b3d55d6df8e7710f99023",
        overlayId: "shadcn.v1",
      },
      "ponytail-audit": {
        repository: "ponytail",
        sourceSubpath: "skills/ponytail-audit",
        stablePath: "skills/ponytail-audit",
        treeSha256:
          "841124c996bada9982fe01e116f9c9283ac16713304ac85093b343e6d2e4b223",
        upstreamTreeSha256:
          "a01e898a4683081ffd344fbdf012a079600ca6e55abc6ab57f4b0fff355e9cd3",
        overlayId: "ponytail-audit.v1",
      },
    },
  },
  topNoticeParts: {
    beforeRevision:
      "# Third-Party Notices\n\n## SBTD Workflow Onboard\n\n- Source: https://github.com/KunoLu/640-skills@",
    betweenRevisionAndStableSet:
      "\n- License: Apache-2.0\n- Retained license: onboard/runtime/LICENSE\n- Retained notice: onboard/runtime/NOTICE\n\n## Home Repo\n\n- License: Apache-2.0\n- Retained license: onboard/runtime/templates/skills/home/LICENSE\n- Retained notice: onboard/runtime/templates/skills/home/NOTICE\n\n## Stable External Skills (stable set ",
    afterStableSet:
      ")\n\n### mattpocock-skills\n\n- Source: https://github.com/mattpocock/skills.git@de544d8daf3a6da0c6e55fee8b0c136bef0b1b8e\n- License: MIT\n- Retained license: onboard/runtime/assets/external-skills/stable/licenses/mattpocock-skills-LICENSE\n\n### impeccable\n\n- Source: https://github.com/pbakaus/impeccable.git@bc91dceb9443dfa14e8c2f4b1e50cfeb30a8d382\n- License: Apache-2.0\n- Retained license: onboard/runtime/assets/external-skills/stable/licenses/impeccable-LICENSE\n- Retained license: onboard/runtime/assets/external-skills/stable/licenses/impeccable-NOTICE.md\n\n### shadcn-ui\n\n- Source: https://github.com/shadcn-ui/ui.git@c666d3cf934de461faf5ebfb24717cf06ab3bbd5\n- License: MIT\n- Retained license: onboard/runtime/assets/external-skills/stable/licenses/shadcn-ui-LICENSE.md\n\n### ponytail\n\n- Source: https://github.com/DietrichGebert/ponytail.git@14f133a35df6c6e629faaec19135c0aa79d05665\n- License: MIT\n- Retained license: onboard/runtime/assets/external-skills/stable/licenses/ponytail-LICENSE\n",
  },
  stableNotice:
    "# Stable External Skills\n\nThis directory contains OMP installation fallbacks. Retained files are\nbyte-identical to the stable supplier; the OMP projection omits selected\nhost descriptors and optional tooling. `MANIFEST.json` binds the actual\ninstalled tree and retains the upstream source identity and attribution.\n\n| Repository | License | Included notices |\n|---|---|---|\n| `mattpocock/skills` | MIT | `licenses/mattpocock-skills-LICENSE` |\n| `pbakaus/impeccable` | Apache-2.0 | `licenses/impeccable-LICENSE`, `licenses/impeccable-NOTICE.md` |\n| `shadcn-ui/ui` | MIT | `licenses/shadcn-ui-LICENSE.md` |\n| `DietrichGebert/ponytail` | MIT | `licenses/ponytail-LICENSE` |\n",
  projection: {
    policyVersion: 1,
    counts: {
      included: 287,
      omitted: 38,
      replaced: 9,
    },
  },
};
