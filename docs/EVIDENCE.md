# Evidence behind the workflow

Use the [reference library](reference/README.md) to find the archived workshop notes and local document cache. Obtain the applicable current repair procedure and confirm the exact instrument revision before any technical work. Public emergency and dismantling guides provide background only. A repair diagnostic excerpt from a different market does not authorise a local repair method. Module refurbishment is an independent workshop activity. No Toyota endorsement, approval of individual-module repairs or guaranteed lifespan is implied.

## Vehicle and fault context

| Reference | Relevant evidence | Consequence |
| --- | --- | --- |
| [Toyota Australia, Prius 20 Series Service & Repair Manual, Aug 2003 to Apr 2009](https://toyotamanuals.com.au/document/landing_page/prius-20-series-service-repair-manual-aug-03-apr-09) and [access requirements](https://toyotamanuals.com.au/electrification-safety-training) | Australian source for the applicable vehicle-specific procedure. Access to EV material is restricted. | Retain the relevant section, revision and measured outcome. The public listing alone supplies no torque, isolation method or installed limits. |
| [Toyota 2004 Prius dismantling guide](https://techinfo.toyota.com/techInfoPortal/staticcontent/en/techinfo/html/prelogin/docs/priusdisman2nd.pdf), HV battery section, and [emergency guide](https://techinfo.toyota.com/techInfoPortal/staticcontent/en/techinfo/html/prelogin/docs/2ndprius.pdf) | 28 NiMH modules at nominal 7.2 V in series give 201.6 V nominal. HV, electrical energy and electrolyte hazards remain relevant. | One isolated module and an assembled HV pack require different procedures. Removing a plug does not prove internal conductors safe. |
| [Toyota RM1076E, 05-672, P0A80, mirror](https://toyotamanuals.gitlab.io/PZ471-Z01S0-CA/htmlweb/rm/rm1076e/m_05_0672.pdf) | 14 monitored pairs. Battery assembly and ECU both appear in the diagnostic context. | Preserve block readings, operating conditions and fault history. Confirm physical numbering on the exact vehicle. Avoid left/right assumptions. |
| [2006 Prius repair manual extract, P0AA6, mirror](https://attachments.priuschat.com/attachment-files/2018/09/152885_2006_Prius_RM_-_DTC_P0AA6_Inspect_Proc.pdf), detection table and inspection 14 | Different detail codes cover different areas. 612 includes battery, ECU, relay and resistor possibilities. A module-to-case step mentions 10 MΩ in a specific diagnostic branch. | Capture the detail code, object, setup, method and both sides. This excerpt does not establish a universal 500 V test or an acceptance band for arbitrary readings. Do not select a voltage using pack voltage or extrapolate between ranges. |

## Device cards

### RC3563

[English manual copy, sections 1–3 and FAQ](https://raw.githubusercontent.com/ludwich66/RC3563/main/RC3563_Manual_English.pdf) describes Kelvin four-wire sensing, a 1 kHz AC test signal, simultaneous DC voltage and auto/manual ranges. It lists a 100 V DC maximum. **Never use it across the assembled traction pack.** Restrict this workflow to separately isolated modules and verified leads.

For an approved single-module screen confirm the identity, select the appropriate voltage and resistance ranges per the actual manual, check stable contact, record **V** and **mΩ** with the conditions and reuse the same method across the group. Different contact points, range, temperature or preparation can confound comparisons. [Hioki's AC and DC measurement overview](https://www.hioki.com/global/industries-solutions/manufacturing/liion-internal-test.html) is a measurement reference only. It supplies no Prius-specific thresholds.

### HOTA F6 and D-500C

[HOTA F6 operating instructions V1.0.5, manual copy](https://4-max.co.uk/pdf/HOTA/HOTA-F6-User%20Manual.pdf), PDF pages 5, 7, 10 and 26 onward. Verify actual firmware, labels and available options. Product capabilities are not a Toyota module recipe.

| Field to check | What the software can establish |
| --- | --- |
| Unit and channel | A1–A4 and B1–B4 are eight scheduling slots. Check electrical separation and the approved simultaneous configuration independently. Never assume outputs are galvanically isolated. |
| Chemistry and size | The target module is six 1.2 V nominal NiMH cells. Confirm the actual isolated module and the NiMH six-cell display. F6 documentation covers NiMH 1–14S. No lithium balance or combined-channel mode is prescribed. |
| Task and protections | For this workflow use ordinary charge or internal discharge only. Preserve separate charge input and discharge output. Review the selected channel, current, endpoint units, termination method, per-cell versus per-module delta peak, temperature monitoring, timer scope, capacity cap and cool-down conditions. Observe the charger continuously. |
| Discharge | Manual lists 12 W internal discharge per channel, with separate limits for other modes. At 7.2 V this is a power-only ceiling near 1.67 A. It is not a guaranteed current. An observed 0.5 A at 7.2 V is about 3.6 W. Verify firmware, mode, setpoint, temperature and message rather than guessing the cause. No regenerative or external discharge into the supply. |
| Input | Manual lists 10.5–30 V DC for the F6. Example D-500C nameplate values of 12 V × 20 A and 24 V × 10 A are 240 W each. Confirm the actual model, rail topology, allowed loads, input limits and margins before using it. Do not pool ratings or prescribe wiring from arithmetic. |
| Time | Remaining Ah divided by sustained observed A gives an ideal discharge-only estimate. At 0.5 A, 5 Ah takes 10 h, and a four-hour limit on that phase permits about 2 Ah. Do not infer available Ah from the clock. Preserve protection events. |

No exact current, charge cap, delta-peak value, number of cycles, SOC target, HV insulation voltage, torque value or protective override is supplied as a live preset. The equipment reference does not resolve what is appropriate for an aged, potentially damaged module.

### ZOYI ZT-1000R

[Meter manual copy](https://colandino.nl/wp-content/uploads/pdf/china-manual/ZT-1000R-Zoyi-user-manual.pdf), insulation measurement precautions, printed pages 13–14. Insulation mode generates a high test voltage. Its precautions require a de-energised object and no external voltage in the test circuit. A battery can itself be a source. **Do not short battery terminals, apply an arbitrary test voltage or connect this function to an energised battery or attached electronics.** If the exact method, disconnections, test points, instrument suitability or reviewer are missing, record the gap and seek the applicable qualified procedure.

Store readings as **megohms (MΩ)** with both terminal sides identified, test voltage, object, reference point, state of isolation, duration, method, range and qualifiers. An overrange is not a numeric pass. Do not average away a worse reading. Record separate final pack evidence. Internal resistance in milliohms differs by a factor of a billion in units.

## Method and data quality

| Measurement | Interpretation |
| --- | --- |
| Discharged mAh | A comparable result requires the same controlled preparation, rest, actual current, endpoint and valid termination. The initial as-found discharge shows remaining charge. Record prior attempts and any interruption separately. |
| Charge input | Input includes losses. Neither a high input nor an early termination establishes discharge capacity. A protection limit is never a target. |
| Timed voltage sag | 1000 × (pre-load V − loaded V) in mV. Require measured current and consistent duration, timing, state and temperature. A bulb nameplate cannot define actual current at module voltage. |
| Apparent DC resistance | Only for a known, nonzero current change and specified immediate sampling instants, 1000 × voltage change in V / current change in A using consistent magnitudes. A long sag, AC meter reading, charger IR and ECU block resistance are different quantities. The seed does not compute DC IR. |
| Retention | Compare a stabilised charged baseline and a later observation with equivalent conditions and no intervening work. A post-discharge rebound can rise. A voltage difference does not quantify lost Ah. |
| Matched pairs | Weaker capacity indicator = min(A,B). Gap = absolute difference. Series resistance sums only when methods match. Equivalent load sag can be summed for comparison. The actual vehicle includes connections and operating conditions. |

[PriusChat module discussion](https://priuschat.com/threads/gen-ii-prius-individual-battery-module-replacement.125588/) and [community reconditioning wiki](https://priuschat.com/wiki/prius-high-voltage-battery-reconditioning/) suggest useful questions about rest, load comparison, fan condition and repeated attempts. Accounts disagree on cycling order and limits. Use a specific post or dated workshop trial as a method source. Check applicability, instrument limits and stop conditions before using it. No forced overcharge, bypassed protection, deliberate deep discharge, direct parallel equalisation, improvised venting, sensor relocation or stall test is part of this project.

## Engineering references

- [Codex best practices](https://developers.openai.com/codex/learn/best-practices), [project instructions](https://developers.openai.com/codex/guides/agents-md), [skills](https://developers.openai.com/codex/skills) and [project configuration](https://developers.openai.com/codex/config-basic). Keep stable rules short, put repeatable checks in scoped skills, use a bounded task and verify results.
- [Docker WSL practices](https://docs.docker.com/desktop/features/wsl/best-practices/), [volumes](https://docs.docker.com/engine/storage/volumes/) and [published ports](https://docs.docker.com/engine/network/port-publishing/). Keep the working tree in Linux and use a named volume. Explicitly bind the published port to loopback.
- [MDN camera capture](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia) and [jsQR](https://github.com/cozmo/jsQR). The phone needs a secure context and permission for live capture. A photo and manual serial entry are available. The local decoder came from jsqr@1.4.0, dist/jsQR.js, minified with Terser 5.51.4 using --compress --mangle. See [licence](../app/vendor/jsQR.LICENSE.txt).
