---
name: seo-geo
description: Manual-only (/seo-geo or $seo-geo). Never auto-invoke. Optimize a
  website for traditional search and AI citation.
license: Apache-2.0
allowed-tools: read grep glob bash
disable-model-invocation: true
metadata:
  sbtd.category: seo
  sbtd.portable: "true"
  sbtd.source-revision: 29c001ada4f97d0bdc90dbbc6824543b325efd49
compatibility: Requires Python 3.10+ and network access; DataForSEO credentials
  and API access are optional.
---

# SEO/GEO Optimization Skill

Optimize a site for traditional search engines (Google, Bing) and AI search engines (ChatGPT, Perplexity, Gemini, Copilot, Claude).

GEO means Generative Engine Optimization: write so an AI search engine cites the page. Those engines cite sources. They do not rank pages. Being cited is the outcome to optimize.

This Skill is manual-only. Another Skill must not invoke it. Native page fetches remain available without it. Upstream provenance and the local modification list are in [NOTICE](NOTICE).

## Workflow

1. Audit the target URL. Completion: title, meta description, H1, robots, sitemap, load time, and AI bot access are recorded.
2. Research the target keywords. Completion: volume, difficulty, competitor coverage, long-tail openings, and international term conflicts are recorded.
3. Apply GEO methods. Completion: citations, statistics, and answer-first structure are applied or explicitly skipped.
4. Apply traditional meta tags and one matching schema type. Completion: the content checklist is done or marked blocked.
5. Validate schema and indexing, then write the report. Completion: the report lists current status and ordered actions.

## References

Open the matching branch only:

- Audit, robots, sitemap, keyword, and validation commands: [commands](references/commands.md)
- FAQPage, meta tags, content structure, and the report shell: [static templates](references/static-templates.md)
- Princeton GEO methods: [geo research](references/geo-research.md)
- JSON-LD types: [schema templates](references/schema-templates.md)
- Platform citation notes: [platforms](references/platforms.md)
- Full ranking factors: [platform algorithms](references/platform-algorithms.md)
- Full audit checklist: [seo checklist](references/seo-checklist.md)
- Optional tools and paid APIs: [tools and APIs](references/tools-and-apis.md)
- Worked example: [case study](examples/opc-skills-case-study.md)
