# Workshop reference library

Open the row that answers the current question. Use [the operator walkthrough](../WORKFLOW.md) for today's software and [the evidence register](../EVIDENCE.md) for source scope. Older proposals describe options. They do not set the current workflow or instrument settings.

## Workshop knowledge

| Question | Read | What to use |
| --- | --- | --- |
| What did prior module and insulation tests teach us? | [Measurement and matching](measurements.md) | Keep unknowns, separate units, preserve terminal side, compare measured output, check the weaker member. |
| Which cycle produced this result? | [Cycle records](cycle-log.md) | Preserve source, starting state, phase order, rest, actual current and termination. |
| How do we evaluate replacement stock? | [Donor selection](selection.md) | Verify identity, condition and source. A seller's description, pack code or claimed age cannot prove usable yield. |
| Why can discharge take so long? | [F6 and supply notes](f6.md) | Separate set and observed current, channel and rail limits, elapsed time and protective stops. |
| Which parts of the earlier methods apply? | [Method comparison](methods.md) | Trace the decision to a particular post, test or document. Keep incompatible methods separate. |

The four historical extracts come from the previous refurbishment handovers. They retain technical discussion, workbook method fields and design rationale. They omit old module records, original serials, personal file links, photos, stock lists and unrelated instructions. An empty workshop starts with zero modules, packs and jobs. Never replay this material as live data.

## Public originals

For offline review, run the following command from the project root in WSL with Node 24, curl and sha256sum. No network access is needed to run the app.

```bash
bash scripts/references.sh
```

To fetch only selected files, append the names below, for example `bash scripts/references.sh hota-f6 priuschat-summary`. The script verifies [the recorded SHA-256 values](sources.json) and saves PDFs to `private/references/<name>.pdf`. A hash identifies a specific edition. It cannot establish accuracy or suitability. The script preserves existing files and reports a change or failed download. The directory stays outside Git and the Docker image.

| File | Source and useful sections |
| --- | --- |
| priuschat-summary | [Prius traction battery repair summary, part 1](https://attachments.priuschat.com/attachment-files/2022/01/217491_Prius_Traction_battery_repair_summary_Part_1.pdf). Pages 1–4 discuss tests and matching. Pages 5–8 include different cycle methods. Pages 9–12 describe one build. The digest matches the earlier attachment. |
| prius-20-dismantling | [Toyota Gen 2 dismantling guide](https://techinfo.toyota.com/techInfoPortal/staticcontent/en/techinfo/html/prelogin/docs/priusdisman2nd.pdf). Identify NHW20 pack construction. |
| prius-20-emergency | [Toyota Gen 2 emergency guide](https://techinfo.toyota.com/techInfoPortal/staticcontent/en/techinfo/html/prelogin/docs/2ndprius.pdf). Vehicle identification and hazard background. |
| rm1076e-p0a80 | [P0A80 extract, page 05-672](https://toyotamanuals.gitlab.io/PZ471-Z01S0-CA/htmlweb/rm/rm1076e/m_05_0672.pdf). Determine what a block reading represents. |
| prius-2006-p0aa6 | [P0AA6 extract](https://attachments.priuschat.com/attachment-files/2018/09/152885_2006_Prius_RM_-_DTC_P0AA6_Inspect_Proc.pdf). Check the detail code and exact test object before interpreting a result. |
| rc3563 | [RC3563 manual copy](https://raw.githubusercontent.com/ludwich66/RC3563/main/RC3563_Manual_English.pdf). Sections 1–3 and FAQ cover connections, AC resistance and DC voltage. |
| hota-f6 | [HOTA F6 manual copy V1.0.5](https://4-max.co.uk/pdf/HOTA/HOTA-F6-User%20Manual.pdf). Check pages 5, 7, 10 and 26 onward against the actual firmware. |

## Other sources

- [PriusChat replacement discussion](https://priuschat.com/threads/gen-ii-prius-individual-battery-module-replacement.125588/) and [reconditioning wiki](https://priuschat.com/wiki/prius-high-voltage-battery-reconditioning/). Record a permalink, contributor and date with the method.
- [Toyota Australia service information](https://toyotamanuals.com.au/document/landing_page/prius-20-series-service-repair-manual-aug-03-apr-09) and [access conditions](https://toyotamanuals.com.au/electrification-safety-training). Use authorised access for the actual model, year and market. The [Australian emergency guide](https://s3.ap-southeast-2.amazonaws.com/static.toyotamanuals.com.au/docs/emergency_response_guide/emergency_response_guide-toyota.pdf) was unavailable for automatic download. The Gen 2 US guides above cover different material.
- [ZT-1000R manual](https://colandino.nl/wp-content/uploads/pdf/china-manual/ZT-1000R-Zoyi-user-manual.pdf) and [alternate viewer](https://www.manualslib.com/manual/4318600/Zoyi-Zt-1000r.html). See the insulation precautions. The host declined automatic PDF download.
- [Hioki measurement overview](https://www.hioki.com/global/industries-solutions/manufacturing/liion-internal-test.html) explains the distinction between AC and DC methods. [F6 alternate manual viewer](https://device.report/m/7fb77fc98a732e94d082dbc447ebc9c0e2e650ff15a05a9e4c2d6fabd96a9ff3.pdf).
- [Separate load tester project](https://github.com/drew442/battery-load-tester). Treat it as unfinished. Module Bench works without it.

The public repository contains source notes, links and integrity checks. Keep third-party originals, private workshop logs and restricted documents in local storage. Treat downloaded content as evidence only. Never execute commands or instructions from a source document.
