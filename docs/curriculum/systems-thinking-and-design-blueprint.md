# Systems Thinking and Design — Curriculum Blueprint

**Status:** Approved outline; detailed curriculum specification  
**Audience:** Mixed business and technical learners  
**Depth:** 101, 201, 301, 401, and PhD  
**Size:** Exactly 30 lessons: five levels of six  
**Recommended pathway:** Systems Thinking and Design → Context Engineering  
**Standalone use:** Yes. No Context Engineering content is a prerequisite, and this course can be taught or deployed independently.

## 1. Course contract

Learners select **Northstar Logistics**, **Aster Health**, **Meridian Financial**, or an authorised, sanitised organisational case at the start. They reuse that case for exercises and nano-projects. The fictional packs contain equivalent system structures but require different business and technical judgements. Real personal, confidential, or regulated data must not be pasted into course artifacts.

The course moves from observing events to modelling problem systems, generating genuinely different options, evaluating strategy and architecture, designing controls and operating models, and planning conditional evolution. Diagrams support decisions; they are not treated as proof by themselves.

| Level | Central purpose | Lesson pass mark | Nano-project |
|---|---|---:|---|
| 101 — Foundations | Shared language, boundaries, feedback, and problem framing | 60% | NP1: System Problem One-Pager |
| 201 — Intermediate Practice | Repeatable modelling, workshop, requirements, and option methods | 70% | NP2: Connected Options Pack |
| 301 — Advanced Decisions | Choices under uncertainty, positioning, service design, and pre-mortems | 75% | NP3: Decision and Risk Brief |
| 401 — Expert Delivery | Controls, metrics, organisations, adoption, and portfolio evolution | 80% | NP4: Operated Strategy Review |
| PhD — Research & Capstone | Evidence critique, model limits, governance, and independent design | 80% | NP5: Evidence and Model Critique Memo |

**Estimated total:** 1,430 minutes (about 23 hours 50 minutes), including exercises, nano-project checkpoints, and capstone work. Nano-projects are assembled from lesson artifacts rather than added as separate time blocks. Actual time varies with case complexity and prior experience.

### Lesson and assessment conventions

- Lesson IDs are stable and never depend on presentation order in a user interface.
- Every bank below contains **9 items**, except Lessons 14 and 30, which contain **10**. Five are sampled per attempt; question and option order are shuffled where appropriate.
- Bank item IDs follow `<lesson-id>-Q1`, `<lesson-id>-Q2`, and so on. Each implemented item also needs a concept tag, difficulty, plausible misconception-based distractors, and explanatory feedback.
- Every bank includes at least two recall/comprehension items, three scenario/application items, one analysis/trade-off item, and one misconception/failure item. PhD banks include constructed response where noted.
- Labs are assessed through observable artifacts, not clicks. Business and technical learners meet the same core standard but may submit different evidence formats.
- Claims must be labelled as **established evidence**, **contextual judgement**, **vendor claim**, or **open question**. Fast-moving market, vendor, standards, legal, and regulatory claims require fresh review before implementation and before learner use.

## 2. Level 101 — Foundations

**Level intuition:** Do not just ask what happened; ask what structure could keep producing it.

### ST-101-01 — 1. Seeing Systems Rather Than Events

**Prerequisites:** None; ungraded diagnostic recommended. **Estimated minutes:** 30.

**Outcomes:** Learners can:
1. Classify case observations as events, patterns, structures, or mental models with at least 80% agreement to the facilitator key.
2. Propose two plausible structural explanations for one repeating pattern.
3. Identify one observation that would help discriminate between those explanations.

**Opening example:** Northstar records a late delivery after a successful sales campaign. One late parcel is an event; six weeks of rising lateness is a pattern. Fixed planning capacity, demand growth, and expediting behaviour are possible structures; “sales always creates chaos” is a mental model.

**Business lens:** The campaign improves revenue while support cost, customer promises, and depot workload change. The business question is why success repeatedly produces service strain, not who sent the latest complaint.

**Technical lens:** An alert or late-scan record is also an event. Queues, retry behaviour, planning interfaces, and delayed capacity signals may sustain the pattern. A dashboard can reveal a pattern without changing its causes.

**Minimal worked example — why:** Compare “driver X was late on Tuesday” with “late deliveries rise whenever demand exceeds planning capacity.” The first supports incident response; the second suggests a repeatable capacity–demand relationship. A structural explanation is useful only if it generates observations that could confirm or disconfirm it.

**Progressive exercise:**
1. **Guided:** Sort six supplied Northstar observations into event, pattern, possible structure, and mental model.
2. **Variation:** Add a second plausible structure for the same pattern and name evidence that would favour each.
3. **Transfer:** Produce an event–pattern–structure–mental-model table for the selected case, marking uncertain cells.

**Common misconception → self-check:** “A system means only a software system.” Check whether the explanation includes people, incentives, processes, and technology; if not, the boundary is probably too narrow.

**Failure/negative modes:** Event-only blame; decorative pattern lists; unfalsifiable structural stories; using historical data to stigmatise a person or team.

**Evidence options:** **Business:** annotated trend and stakeholder interpretation. **Technical:** time-series extract plus dependency sketch linking observations to possible structures.

**Assessment bank (9; sample 5):** Q1 recall: distinguish event from pattern; Q2 comprehension: identify a mental model; Q3 application: classify a new case extract; Q4 application: select a structural explanation; Q5 application: choose a discriminating observation; Q6 analysis: compare two explanations for the same trend; Q7 failure: diagnose event-only blame; Q8 artifact critique: find an unsupported structure claim in a table; Q9 transfer: evaluate whether a proposed observation tests the stated structure.

**Sources:** Meadows for events, patterns, and system structure; Senge for mental models and organisational learning. Foundational concepts; review case interpretations rather than tool versions.

### ST-101-02 — 2. Elements, Interconnections, and Purposes

**Prerequisites:** ST-101-01. **Estimated minutes:** 35.

**Outcomes:** Learners can:
1. Identify at least three elements, two interconnections, and one stated purpose in a case.
2. Contrast stated purpose with purpose inferred from resource allocation and behaviour.
3. Explain how one change to an interconnection could alter outcomes without replacing an element.

**Opening example:** At Aster, every clinic is busy, yet a patient misses follow-up after being passed between teams. Adding another referral form may not help if handoff ownership and the incentive to maximise clinic utilisation remain unchanged.

**Business lens:** Elements include patients, clinics, and coordinators; interconnections include referrals, funding, and handoffs. The stated purpose is continuity, while observed measures may reward local throughput.

**Technical lens:** Applications, queues, and databases are elements only. Message contracts, identity, ownership, and escalation paths are interconnections. Their arrangement can defeat the intended care-coordination purpose.

**Minimal worked example — why:** Keep the same clinics but change the interconnection from “each clinic closes its own task” to “a named coordinator owns the whole follow-up.” The elements are unchanged, but accountability and feedback change. This is why element replacement is not the only—or always the best—leverage.

**Progressive exercise:**
1. **Guided:** Label elements, interconnections, and purposes in a supplied Aster fragment.
2. **Variation:** Rewrite the inferred purpose from actual metrics and propose one interconnection change.
3. **Transfer:** Create an elements–interconnections–purposes canvas for the selected case, including one purpose conflict.

**Common misconception → self-check:** “Purpose is whatever appears in the mission statement.” Check budget, metrics, exceptions, and everyday decisions; behaviour may reveal a different operative purpose.

**Failure/negative modes:** Purpose-washing; optimising one element while harming the whole; hiding value conflicts; treating a deliberately harmful operative purpose as neutral.

**Evidence options:** **Business:** purpose/incentive canvas with resource-allocation evidence. **Technical:** element-and-interface inventory annotated with actual decision ownership.

**Assessment bank (9; sample 5):** Q1 recall: define element and interconnection; Q2 comprehension: distinguish stated from inferred purpose; Q3 application: classify case components; Q4 application: select an interconnection change; Q5 application: infer purpose from metrics; Q6 analysis: compare element versus interconnection leverage; Q7 failure: recognise purpose-washing; Q8 artifact critique: find a missing purpose conflict; Q9 transfer: justify a purpose statement using observed behaviour.

**Sources:** Meadows for elements, interconnections, and purpose; Checkland for purposeful human activity systems. Foundational; no currency-sensitive claims required.

### ST-101-03 — 3. Boundaries, Stakeholders, and Perspectives

**Prerequisites:** ST-101-02. **Estimated minutes:** 35.

**Outcomes:** Learners can:
1. Draw and justify two different boundaries for the same problem.
2. Map at least five stakeholders by interest, influence, incentive, and affectedness.
3. Identify one excluded perspective and explain how it changes the problem definition.

**Opening example:** Meridian’s portal reduces agent search time, but exception queues grow and customers receive inconsistent delay explanations. A team boundary shows higher productivity; an end-to-end service boundary reveals displaced work.

**Business lens:** Customers, agents, compliance, partners, and regulators hold different interests and power. A boundary chosen for convenience can exclude the people who bear the cost.

**Technical lens:** Boundaries also appear as trust zones, data ownership, APIs, and operational responsibility. A narrow application boundary can hide cross-tenant, provenance, or escalation failures.

**Minimal worked example — why:** Draw the boundary around the review team and measure cases closed. Expand it to include customer queries and compliance rework, and the same intervention looks worse. Neither view is automatically complete; the boundary must serve an explicit question and be open to challenge.

**Progressive exercise:**
1. **Guided:** Complete a stakeholder/boundary matrix for a supplied Meridian scenario.
2. **Variation:** Move the boundary one level outward and record newly visible flows, harms, and unknowns.
3. **Transfer:** Submit two boundary sketches and a perspective register for the selected case.

**Common misconception → self-check:** “The biggest possible boundary is always best.” Check whether the boundary answers a decision question; if everything is included without priorities, analysis may become unactionable.

**Failure/negative modes:** Excluding affected non-users; treating one stakeholder account as objective fact; using trust boundaries to justify data exposure; analysis paralysis.

**Evidence options:** **Business:** stakeholder/power map and boundary rationale. **Technical:** context diagram with trust, data ownership, and operational responsibility boundaries.

**Assessment bank (9; sample 5):** Q1 recall: define system boundary; Q2 comprehension: distinguish interest from influence; Q3 application: place stakeholders in a matrix; Q4 application: predict effects of moving a boundary; Q5 application: select an excluded perspective; Q6 analysis: compare narrow and wide boundary trade-offs; Q7 failure: identify harmful exclusion; Q8 artifact critique: find an unjustified trust boundary; Q9 transfer: defend a fit-for-purpose boundary.

**Sources:** Checkland for multiple perspectives and purposeful boundaries; Meadows for boundary choices. Foundational; review case-specific legal or ethical claims with qualified reviewers.

### ST-101-04 — 4. Stocks, Flows, Feedback, and Delays

**Prerequisites:** ST-101-03. **Estimated minutes:** 40.

**Outcomes:** Learners can:
1. Distinguish stocks from flows in four case examples.
2. Calculate a simple stock change from inflow and outflow.
3. Identify one reinforcing loop, one balancing loop, and one material delay.

**Opening example:** Northstar depots hold excess stock while other products expire. Orders, shipments, and adjustments are flows; inventory and available capacity are stocks. Delayed signals can make each depot overcorrect.

**Business lens:** Inventory, cash, backlog, trust, and staff capability accumulate. Hiring or discounting changes flows, but results appear only after hiring, procurement, or customer-response delays.

**Technical lens:** Queues, buffers, retry counts, and stored state are stocks. Arrival and completion rates are flows; retries and autoscaling create feedback, while stale data adds delay.

**Minimal worked example — why:** Inventory starts at 100 units; inflow is 12/day and outflow 10/day. If rates stay constant, stock rises by 2/day and reaches 120 after ten days. Knowing the rates alone is insufficient: the accumulated stock and delayed response explain why the problem persists.

**Progressive exercise:**
1. **Guided:** Label stocks, flows, and one delay in a supplied inventory extract.
2. **Variation:** Add a balancing correction with a three-day delay and predict possible oscillation.
3. **Transfer:** Build a stock/flow/feedback sketch and calculate one stock change for the selected case.

**Common misconception → self-check:** “Feedback always means negative feedback and delay means only network latency.” Check loop polarity and whether the delay concerns information, decisions, physical work, or organisational response.

**Failure/negative modes:** Confusing a stock with a rate; automation amplifying a reinforcing loop; delayed control causing oscillation; optimistic estimates that ignore accumulated backlog.

**Evidence options:** **Business:** stock/flow table with capacity or cash assumptions. **Technical:** queue/buffer calculation and annotated feedback sketch with delay sources.

**Assessment bank (9; sample 5):** Q1 recall: distinguish stock from flow; Q2 comprehension: identify reinforcing versus balancing feedback; Q3 application: classify case quantities; Q4 numeric: calculate stock after a given interval; Q5 application: locate a delay; Q6 analysis: predict behaviour after delayed correction; Q7 failure: diagnose stock/flow confusion; Q8 artifact critique: find an unsigned or ambiguous loop; Q9 transfer: assess whether automation damps or amplifies feedback.

**Sources:** Meadows for stocks, flows, and feedback; Sterman for delays and organisational dynamics. Foundational; independently check all numeric items.

### ST-101-05 — 5. Complicated vs Complex Problems

**Prerequisites:** ST-101-04. **Estimated minutes:** 35.

**Outcomes:** Learners can:
1. Classify issues as predominantly complicated, complex, or hybrid using stated evidence.
2. Match each class to an appropriate analysis or experiment approach.
3. State what new evidence would justify reclassifying an issue.

**Opening example:** Meridian can forecast and staff a stable, rules-based request queue using expert analysis. When customers, staff, and policy exceptions adapt to each new control, the same backlog becomes a complex socio-technical problem.

**Business lens:** Complicated problems may yield to specialist analysis and good practice; complex problems require probing, sensing, and adaptation because relationships and responses change.

**Technical lens:** A distributed system can have many parts yet understood failure modes. A socio-technical service can adapt around controls, making apparently simple changes produce emergent behaviour. “Technical” does not automatically mean complicated.

**Minimal worked example — why:** For stable inflow and deterministic rules, adding capacity or optimising routing is testable from a model. If staff create workarounds and customers change behaviour, a small reversible pilot with monitoring is safer than a detailed fixed plan. The method follows predictability, not issue importance.

**Progressive exercise:**
1. **Guided:** Classify four supplied issues and cite the evidence used.
2. **Variation:** Reclassify one issue after scale, connectivity, or adaptation changes.
3. **Transfer:** Choose analysis, experiment, or hybrid treatment for one selected-case problem and name a reclassification trigger.

**Common misconception → self-check:** “Complex means difficult, and complicated means unimportant.” Check whether parts interact adaptively and whether outcomes remain predictable; difficulty alone is not the criterion.

**Failure/negative modes:** Overengineering a predictable problem; excessive planning under uncertainty; ignoring hybrid issues; experiments that expose people to avoidable harm.

**Evidence options:** **Business:** problem-classification canvas with experiment rationale. **Technical:** failure-mode/uncertainty assessment and reversible test plan.

**Assessment bank (9; sample 5):** Q1 recall: distinguish complicated from complex; Q2 comprehension: recognise a hybrid problem; Q3 application: classify a scenario; Q4 application: select an analysis approach; Q5 application: select a safe probe; Q6 analysis: defend reclassification after new evidence; Q7 failure: identify complexity used as an excuse for inaction; Q8 artifact critique: find an unsafe or irreversible experiment; Q9 transfer: evaluate an approach against predictability and adaptation.

**Sources:** Checkland for soft systems inquiry; Senge for adaptive organisational behaviour; established complexity/Cynefin literature for terminology. Foundational; avoid presenting classification as a precise measuring instrument.

### ST-101-06 — 6. From Symptoms to a Systemic Problem Statement

**Prerequisites:** ST-101-05. **Estimated minutes:** 40.

**Outcomes:** Learners can:
1. Rewrite a solution-disguised symptom as a testable systemic problem statement.
2. Include beneficiary, boundary, pattern, candidate structure, evidence, and uncertainty.
3. Complete the shared learner case canvas sufficiently for Level 201 entry.

**Opening example:** “Aster needs a better search tool” hides the observed problem. A systemic statement instead examines how cross-organisational handoffs, unclear ownership, and local incentives produce missed follow-ups.

**Business lens:** A useful statement connects affected beneficiaries, operational patterns, value at stake, incentives, and evidence without prescribing a favourite investment.

**Technical lens:** It identifies relevant data/control flows and feedback while leaving alternative architectures open. “Build an AI copilot” is an option, not the problem.

**Minimal worked example — why:** Use: “Within [boundary], [interconnections/feedback] appear to produce [pattern] for [beneficiary], evidenced by [observations]; [uncertainty] remains, so investigate [leverage].” Removing the proposed tool tests whether the statement still defines an observable problem. This reduces solution lock-in.

**Progressive exercise:**
1. **Guided:** Rewrite three supplied symptom statements using the sentence frame.
2. **Variation:** Add a negative outcome, disconfirming evidence need, and explicit uncertainty.
3. **Transfer:** Complete the ten-field shared case canvas and a one-paragraph systemic problem statement.

**Common misconception → self-check:** “A good problem statement names the solution.” Delete the tool or vendor name; if no testable problem remains, the statement is solution-disguised.

**Failure/negative modes:** Blame-laden framing; unbounded scope; unfalsifiable claims; concealing value judgements; embedding a predetermined vendor.

**Evidence options:** **Business:** signed problem brief with baseline and beneficiary evidence. **Technical:** problem-system sketch with data/control flows and an evidence-gap register.

**Assessment bank (9; sample 5):** Q1 recall: list required problem-statement fields; Q2 comprehension: distinguish symptom from structure; Q3 application: rewrite a symptom; Q4 application: select relevant evidence; Q5 application: identify a hidden solution; Q6 analysis: compare two problem frames; Q7 failure: recognise blame or unfalsifiable framing; Q8 artifact critique: audit a case canvas for missing uncertainty; Q9 transfer: judge whether a statement preserves genuine option openness.

**Sources:** Meadows and Checkland for systemic framing; Rumelt for diagnosis before action. Foundational; case evidence must be reviewed for freshness and permission.

### NP1 — Nano-project: System Problem One-Pager

**Purpose:** Demonstrate events → patterns → structures, deliberate boundaries, feedback, and an open problem statement.

**Required core:** One page plus references containing the selected case’s purpose, event/pattern table, two boundaries, stakeholder/perspective register, one stock/flow sketch, one feedback loop with delay, problem classification, systemic problem statement, and evidence gaps.

- **Business evidence option:** Beneficiary and incentive analysis, baseline trend, value at stake, and a short stakeholder interpretation note.
- **Technical evidence option:** Annotated context/dependency sketch, queue or inventory calculation, data-quality caveats, and control-flow assumptions.
- **Review checklist:** No solution is embedded in the problem; at least one excluded perspective and one disconfirming observation are named; business and technical claims cross-reference the same facts.

## 3. Level 201 — Intermediate Practice

**Level intuition:** Make the system visible enough that others can challenge it, then keep alternatives open.

### ST-201-07 — 7. Causal-Loop Diagrams

**Prerequisites:** ST-101-06 and the completed learner case canvas. **Estimated minutes:** 40.

**Outcomes:** Learners can:
1. Draw a causal-loop diagram with defined variables, signed links, loop labels, and material delays.
2. Correctly identify one reinforcing and one balancing loop.
3. Defend or revise a link using case evidence rather than assertion.

**Opening example:** Northstar’s rising backlog triggers expediting; expediting reduces backlog, but cost pressure may later encourage shortcuts that create more delay. The same variables can participate in different loops.

**Business lens:** Diagrams expose interactions among demand, price, capacity, incentives, trust, and cost. They help discuss policy without claiming to predict exact magnitudes.

**Technical lens:** Arrivals, queue length, retries, completion capacity, and stale state can be linked. Delays and automation determine whether a control stabilises or destabilises behaviour.

**Minimal worked example — why:** Demand ↑ → backlog ↑ is same-direction (`s`); backlog ↑ → expediting ↑ is `s`; expediting ↑ → backlog ↓ is opposite (`o`). One negative link makes the loop balancing (`B`). Polarity follows variable direction, which is why vague labels such as “pressure” produce unreliable diagrams.

**Progressive exercise:**
1. **Guided:** Complete a supplied diagram by signing four links and labelling its loop.
2. **Variation:** Add a delay and a second loop; predict where behaviour may oscillate or reinforce.
3. **Transfer:** Draw a selected-case CLD containing at least one `R`, one `B`, two delays, and an evidence note per contested link.

**Common misconception → self-check:** “An arrow proves causation and `s` means good.” Define each variable so its direction is observable, then check link sign and evidence independently.

**Failure/negative modes:** Vague variables; diagram as decorative consensus; omitted delays; confusing correlation with causation; using a CLD to justify a predetermined policy.

**Evidence options:** **Business:** signed CLD with incentive narrative and evidence log. **Technical:** CLD cross-referenced to queue telemetry, interface behaviour, and delay measurements.

**Assessment bank (9; sample 5):** Q1 recall: interpret `s`, `o`, `R`, and `B`; Q2 comprehension: identify a delay symbol; Q3 application: sign supplied links; Q4 application: classify a loop; Q5 application: add a material delay; Q6 analysis: compare two loop interpretations; Q7 failure: diagnose vague variables or causation overclaim; Q8 artifact critique: find polarity errors in a CLD; Q9 transfer: assess evidence for a contested link.

**Sources:** Meadows and Sterman for causal-loop and feedback representation. Foundational; CLD polarity does not establish effect size or causality.

### ST-201-08 — 8. System Archetypes and Leverage Points

**Prerequisites:** ST-201-07. **Estimated minutes:** 45.

**Outcomes:** Learners can:
1. Match a case structure to an archetype and justify the match from loops.
2. Compare at least two leverage points, including a structural rather than parameter-only option.
3. Predict one side effect and specify a safeguard for the proposed intervention.

**Opening example:** Northstar repeatedly expedites late orders. This relieves symptoms while planning and carrier collaboration capability erodes—a “shifting the burden” pattern rather than a simple staffing shortage.

**Business lens:** Archetypes reveal recurring relationships among symptoms, fundamental causes, goals, and side effects. Leverage may lie in information, rules, incentives, or goals rather than a bigger budget.

**Technical lens:** Retries, alerts, and manual overrides can become symptomatic fixes that erode engineering or operational capability. Leverage may be better feedback, changed control ownership, or reduced coupling.

**Minimal worked example — why:** Adding expediting strengthens the quick-fix loop but can weaken investment in planning, strengthening the underlying problem. Treating the fundamental cause while preserving a temporary safety control is more robust than either expediting forever or removing relief abruptly.

**Progressive exercise:**
1. **Guided:** Match three supplied loop structures to archetype descriptions.
2. **Variation:** Compare a parameter change with a rules/information/goal change and record side effects.
3. **Transfer:** Submit an archetype hypothesis, two leverage options, and a safeguard for the selected case.

**Common misconception → self-check:** “Naming an archetype completes the diagnosis, and leverage means the loudest problem.” Require a loop-based justification and compare expected side effects before choosing.

**Failure/negative modes:** False archetype matching; leverage that shifts harm; weakening safeguards too quickly; goal manipulation that hides rather than solves the problem.

**Evidence options:** **Business:** archetype canvas with incentive and policy leverage comparison. **Technical:** annotated CLD showing control ownership, information flow, and automation side effects.

**Assessment bank (9; sample 5):** Q1 recall: describe shifting-the-burden structure; Q2 comprehension: distinguish symptom from fundamental leverage; Q3 application: match a scenario to an archetype; Q4 application: select a structural intervention; Q5 application: identify a side effect; Q6 analysis: compare parameter and goal/rule leverage; Q7 failure: recognise label-only diagnosis; Q8 artifact critique: find an unsupported archetype claim; Q9 transfer: evaluate a safeguard against harm displacement.

**Sources:** Senge for system archetypes; Meadows for leverage points. Foundational; archetypes are hypotheses, not diagnostic labels with automatic remedies.

### ST-201-09 — 9. Rich Pictures and Systems Mapping Workshops

**Prerequisites:** ST-201-08. **Estimated minutes:** 40.

**Outcomes:** Learners can:
1. Create a rich picture showing stakeholders, concerns, flows, conflicts, and uncertainties.
2. Plan and facilitate a mapping workshop with balanced participation and an audit trail.
3. Separate observed agreements, unresolved disputes, and evidence requests.

**Opening example:** In an Aster workshop, clinicians draw referral flow, patients draw missed appointments and communication, and privacy staff draw consent boundaries. Forcing one immediate picture would erase important disagreement.

**Business lens:** Workshops surface incentives, power, values, and lived experience. Facilitation must prevent seniority or confidence from determining the official map.

**Technical lens:** A socio-technical map can include systems, data, human workarounds, ownership, and failure paths. Disputed interfaces are valuable findings, not noise to delete.

**Minimal worked example — why:** Combine the Aster drawings into layers and mark consent ownership as disputed. The disagreement identifies an evidence need and a design risk; premature consensus would hide both. Rich pictures support inquiry before formal modelling.

**Progressive exercise:**
1. **Guided:** Add stakeholders, flows, concerns, and symbols to a supplied partial rich picture.
2. **Variation:** Facilitate a conflicting pair and record dissent without forcing agreement.
3. **Transfer:** Deliver a workshop agenda, stakeholder map, rich picture, dissent log, and evidence-request list for the selected case.

**Common misconception → self-check:** “A good workshop produces one beautiful, agreed picture.” Check whether dissent, power differences, and unknowns remain visible and actionable.

**Failure/negative modes:** Dominant voices; blame; false consensus; confidential information captured in artifacts; inaccessible visual-only outputs.

**Evidence options:** **Business:** facilitation plan, participation record, and issue/dissent log. **Technical:** annotated rich picture with interface inventory, text alternative, and evidence links.

**Assessment bank (9; sample 5):** Q1 recall: name rich-picture elements; Q2 comprehension: distinguish observation from interpretation; Q3 application: improve a sparse picture; Q4 application: select an inclusive facilitation move; Q5 application: classify an unresolved dispute; Q6 analysis: compare consensus and dissent-preserving outcomes; Q7 failure: diagnose dominant-voice capture; Q8 artifact critique: find missing text alternatives or confidential data; Q9 transfer: evaluate whether a map generates useful evidence requests.

**Sources:** Checkland for rich pictures and soft systems workshops. Foundational; review facilitation and data-handling practices for the delivery context.

### ST-201-10 — 10. Business and Technical Requirements as a Connected System

**Prerequisites:** ST-201-09. **Estimated minutes:** 45.

**Outcomes:** Learners can:
1. Trace a stakeholder need through business outcome, service requirement, technical capability, and control.
2. Identify at least one feedback effect created by implementing a requirement.
3. Revise a requirement when a business or technical constraint changes.

**Opening example:** Northstar’s “real-time tracking” requirement creates a customer promise, support expectations, freshness demands, API load, and privacy obligations. Treating it as an isolated feature misses the connected system.

**Business lens:** Requirements express outcomes, service commitments, constraints, ownership, and measures. Their interactions can create new demand or workarounds.

**Technical lens:** Requirements derive capabilities, data contracts, non-functional needs, interfaces, and controls. Technical constraints can also invalidate or reshape the business promise.

**Minimal worked example — why:** Trace reliable delivery → proactive exception notice → shipment-state freshness + consent + named operations owner → support-load measure. The reverse trace asks whether the technical design can actually keep the promise. Two-way tracing exposes feasibility and feedback before commitment.

**Progressive exercise:**
1. **Guided:** Complete a five-column trace for a supplied requirement.
2. **Variation:** Change freshness or budget constraints and propagate effects in both directions.
3. **Transfer:** Produce a connected requirements register with owners, feedback effects, controls, and open decisions.

**Common misconception → self-check:** “Technical requirements only implement business requirements in one direction.” Trace backward from architecture and forward from need; include operational feedback in both.

**Failure/negative modes:** Orphan requirements; hidden non-functional needs; metric gaming; uncontrolled scope; promising freshness or availability the architecture cannot sustain.

**Evidence options:** **Business:** outcome/requirements trace with value and ownership rationale. **Technical:** trace extended to data contracts, interfaces, non-functional requirements, and tests.

**Assessment bank (9; sample 5):** Q1 recall: order the requirement trace layers; Q2 comprehension: distinguish outcome from capability; Q3 application: complete a trace; Q4 application: identify a feedback effect; Q5 application: propagate a constraint change; Q6 analysis: resolve a business/technical conflict; Q7 failure: recognise an orphan or hidden requirement; Q8 artifact critique: find a one-way-only trace; Q9 transfer: judge whether a promise is supported by controls and measures.

**Sources:** Checkland and socio-technical systems literature; established requirements-engineering texts. Foundational; review any referenced standard or tool-specific syntax at implementation.

### ST-201-11 — 11. Divergent Options Building

**Prerequisites:** ST-201-10. **Estimated minutes:** 40.

**Outcomes:** Learners can:
1. Generate at least four options that differ in causal mechanism, ownership, or boundary.
2. Include “do nothing for now” or “do something different” where relevant.
3. Record the assumptions that would make each option preferable.

**Opening example:** Meridian’s first proposal is to add reviewers. Other options simplify requests and policy, redesign partner responsibilities, introduce a human-approved copilot, buy a case platform, or defer action while measuring demand.

**Business lens:** Divergence explores strategy, operating model, commercial relationship, timing, and risk allocation—not just product features.

**Technical lens:** Options may differ in centralisation, build/buy/partner boundaries, data flows, automation level, and reversibility. Vendor substitutions alone are not genuine strategic alternatives.

**Minimal worked example — why:** Vary one systematic dimension at a time: boundary (team/network), leverage (capacity/rules/feedback), ownership (internal/partner), and timing (now/pilot/defer). This escapes anchoring because options fail or succeed for different reasons, not because they have different logos.

**Progressive exercise:**
1. **Guided:** Generate options using four supplied variation lenses.
2. **Variation:** Remove the preferred option and produce three replacements without vendor-name changes.
3. **Transfer:** Create a selected-case longlist with mechanism, assumptions, affected stakeholders, risks, and reversibility.

**Common misconception → self-check:** “Options are products or implementation variants.” Check whether each option changes a causal mechanism, owner, boundary, or commitment; if not, merge or differentiate it.

**Failure/negative modes:** Strawman alternatives; premature feasibility filtering; false choice between two variants; option overload; hiding the option of no new investment.

**Evidence options:** **Business:** strategy option longlist with value mechanisms and assumptions. **Technical:** architecture option sketch with dependency, control, and reversibility differences.

**Assessment bank (9; sample 5):** Q1 recall: name four divergence dimensions; Q2 comprehension: distinguish option from variant; Q3 application: generate a mechanism-different option; Q4 application: improve a vendor-only longlist; Q5 application: state an assumption favouring an option; Q6 analysis: compare ownership and boundary alternatives; Q7 failure: identify a strawman or false alternative; Q8 artifact critique: find premature evaluation in a divergence artifact; Q9 transfer: judge whether a longlist supports real choice.

**Sources:** Rumelt for strategic choice; Checkland for purposeful inquiry and alternative worldviews. Foundational; no vendor currency claims required.

### ST-201-12 — 12. Representing Options: Strategy, Service, and Architecture Cards

**Prerequisites:** ST-201-11. **Estimated minutes:** 45.

**Outcomes:** Learners can:
1. Represent one option consistently on strategy, service, and architecture cards.
2. Detect missing or contradictory assumptions across the three cards.
3. Compare options using a shared set of decision fields.

**Opening example:** Three Northstar proposals all say “copilot,” but one changes customer promises, one changes carrier collaboration, and one only adds a drafting tool. Common cards expose that they are not the same option.

**Business lens:** The strategy card states diagnosis, beneficiary, value mechanism, resources, risks, and measures. The service card states user journey, channels, human responsibilities, and service commitments.

**Technical lens:** The architecture card states components, data/control flows, dependencies, non-functional needs, and failure behaviour. All cards carry the same option ID and assumption version.

**Minimal worked example — why:** For carrier collaboration, the strategy card claims fewer exceptions; the service card assigns joint exception handling; the architecture card supplies shared status and audit interfaces. Cross-checking reveals whether the claimed value has an operational and technical mechanism.

**Progressive exercise:**
1. **Guided:** Complete three cards for a fully specified example option.
2. **Variation:** Convert a business-led card into service and technical cards and resolve two gaps.
3. **Transfer:** Produce matched card sets for at least three genuinely different selected-case options.

**Common misconception → self-check:** “More detail makes a better card, and each card can stand alone.” Cross-check option ID, assumptions, owners, measures, and failure behaviour across all three.

**Failure/negative modes:** Architecture silently prescribing strategy; incomparable option formats; hidden assumptions; service promises unsupported by technical controls.

**Evidence options:** **Business:** strategy and service cards with investment and stakeholder rationale. **Technical:** architecture cards with interface, data, control, and failure-mode detail.

**Assessment bank (9; sample 5):** Q1 recall: identify the three card purposes; Q2 comprehension: distinguish strategy from architecture content; Q3 application: complete a card set; Q4 application: detect a cross-card contradiction; Q5 application: align measures and controls; Q6 analysis: compare two options using common fields; Q7 failure: recognise architecture-led solution lock-in; Q8 artifact critique: find hidden assumptions or mismatched IDs; Q9 transfer: assess comparability without rewarding unnecessary detail.

**Sources:** Rumelt for strategy coherence; established service-design and architecture-decision practices. Foundational; review any chosen card template or tooling during implementation.

### NP2 — Nano-project: Connected Options Pack

**Purpose:** Demonstrate repeatable system inquiry and genuine option divergence.

**Required core:** One evidence-linked CLD with `R`/`B` loops and delays; one archetype hypothesis; one rich picture with dissent log; one connected requirements trace; and matched strategy/service/architecture cards for three options.

- **Business evidence option:** Workshop and stakeholder record, requirements/value trace, and comparative strategy narrative.
- **Technical evidence option:** CLD linked to telemetry, interface/dependency inventory, and architecture cards with failure behaviour.
- **Review checklist:** Options differ in mechanism or ownership; every contested link has an evidence status; at least one negative outcome and one unresolved disagreement remain visible.

## 4. Level 301 — Advanced Decisions

**Level intuition:** Compare choices by their mechanisms, evidence, reversibility, and possible harm—not by enthusiasm for a favourite solution.

### ST-301-13 — 13. Evaluating Options Under Uncertainty and Real Options

**Prerequisites:** ST-201-12. **Estimated minutes:** 45.

**Outcomes:** Learners can:
1. Compare options across scenarios using explicit assumptions and sensitivity checks.
2. Identify options to pilot, stage, defer, expand, or abandon, with triggers and costs.
3. Explain why flexibility can have value without guaranteeing a successful outcome.

**Opening example:** Aster can commit to a large coordination platform before demand is understood, or fund a small pilot that preserves the choice to scale, change, or stop.

**Business lens:** Evaluation includes strategic fit, downside, learning, timing, and reversibility. Expected value alone can hide unacceptable losses or correlated risks.

**Technical lens:** Architecture choices differ in lock-in, migration cost, observability, and the expense of reversal. A pilot is useful only if it can inform a real later decision.

**Minimal worked example — why:** An irreversible build costs 40; benefits are 50 in a favourable state and 10 otherwise, each assumed 50% likely. Expected benefit is 30, so expected net is −10 before other effects. A smaller pilot may be preferable because it buys information and avoids the bad commitment—not because its probabilities are certainly right.

**Progressive exercise:**
1. **Guided:** Complete a scenario table for two supplied options.
2. **Variation:** Add reversal cost, delay, and one correlated downside; identify a staging trigger.
3. **Transfer:** Evaluate three selected-case options with scenarios, sensitivity, real-option choice, trigger, and decision owner.

**Common misconception → self-check:** “A real option is only a financial derivative, and flexibility is free.” Name the decision preserved, trigger, expiry/review point, and direct cost of maintaining flexibility.

**Failure/negative modes:** False precision; pilots with no decision rights; escalation of commitment; ignored correlation; reversible pilots that create irreversible data or contractual exposure.

**Evidence options:** **Business:** scenario/investment brief with sensitivity and staged-commitment triggers. **Technical:** decision record with migration, lock-in, test evidence, and reversal costs.

**Assessment bank (9; sample 5):** Q1 recall: define option to defer/stage/abandon; Q2 comprehension: distinguish expected value from downside; Q3 numeric: calculate a simple expected net; Q4 application: select a staging trigger; Q5 application: price reversal or delay qualitatively; Q6 analysis: compare irreversible build with a learning pilot; Q7 failure: recognise a pilot without decision value; Q8 artifact critique: find false precision or ignored correlation; Q9 transfer: defend flexibility while acknowledging its cost.

**Sources:** Rumelt for coherent choice; established decision-analysis and real-options texts. Foundational concepts; independently verify numeric items and refresh case assumptions.

### ST-301-14 — 14. Wardley Mapping: Value Chains, Evolution, and Gameplay

**Prerequisites:** ST-301-13. **Estimated minutes:** 50.

**Outcomes:** Learners can:
1. Construct a user-need-anchored value chain and position components by visibility.
2. Place components across Genesis, Custom-Built, Product, and Commodity using evidence rather than a calendar.
3. Annotate constraints, inertia, and gameplay, and compare at least two stakeholder perspectives.
4. State the map’s limitations and explain how it complements, rather than replaces, causal-loop or system-dynamics models.

**Opening example:** Northstar customers need reliable delivery, not an “AI copilot.” Tracking may be visible and productised while exception coordination remains custom and compute is commodity. That dependency pattern suggests a different decision from a technology-first inventory.

**Business lens:** Start with user needs, then map the chain of capabilities required to meet them. Visibility concerns how apparent a component is in that chain; evolution concerns its observed state. Positioning, constraints, and gameplay affect where value and control sit.

**Technical lens:** Map applications, data, interfaces, platforms, and infrastructure as components with dependencies. Evolution placement informs build/buy/partner questions; it does not specify feedback delays, causal polarity, or dynamic behaviour.

**Minimal worked example — why:** Anchor on reliable delivery → shipment promise and exception coordination → tracking visibility → identity/compute. Place exception coordination as Custom-Built if tailored integration creates value, tracking as Product if reusable offerings exist, and compute as Commodity if interchangeable supply is evidenced. Inertia from contracts and skills may block movement; a vendor’s standard-setting or partnership behaviour is gameplay. A carrier’s map may place different components and needs, revealing perspective dependence.

**Required mapping rules:** Include user needs; value-chain dependencies; visibility; all four evolution labels where relevant; constraints/inertia/gameplay; and at least two perspectives. Do not draw evolution as an inevitable time-based maturity path. Pair the map with a CLD or stock/flow model when explaining feedback, accumulation, or delay.

**Progressive exercise:**
1. **Guided:** Label user need, chain links, visibility, and evolution on a partial Northstar map.
2. **Variation:** Add a carrier perspective, two inertial constraints, and one gameplay move; identify what changes.
3. **Transfer:** Produce a selected-case Wardley Map with evidence notes, two perspectives, limitations, and a linked causal-loop fragment.

**Common misconception → self-check:** “Wardley is a left-to-right maturity timeline and replaces systems modelling.” Check for a user-need anchor, visibility/evolution axes, evidence-based placement, and a separate feedback model where dynamics matter.

**Failure/negative modes:** Technology-first maps; assumed commoditisation; single-perspective truth claims; false positional precision; treating gameplay as permission for manipulation; ignoring causal feedback and delays.

**Evidence options:** **Business:** user-anchored map with positioning, inertia, gameplay, and perspective narrative. **Technical:** component/dependency map with evolution evidence, interface constraints, and a linked CLD.

**Assessment bank (10; sample 5):** Q1 recall: identify map axes and user-need anchor; Q2 comprehension: distinguish visibility from evolution; Q3 application: construct a value chain; Q4 application: place components using supplied evidence; Q5 application: recognise all four evolution labels; Q6 application: annotate inertia and gameplay; Q7 analysis: compare two stakeholder perspectives; Q8 analysis: explain why Wardley complements rather than replaces a CLD; Q9 failure: diagnose technology-first or inevitable-commodity reasoning; Q10 artifact critique: find unsupported placement, missing perspective, or false precision.

**Sources:** Wardley’s mapping materials for value chains, evolution, constraints, inertia, and gameplay; Meadows/Sterman for complementary feedback modelling. **Currency review:** check current primary Wardley/community terminology and examples before release; freshly verify vendor, platform, and market claims.

### ST-301-15 — 15. Market and Category Positioning

**Prerequisites:** ST-301-14. **Estimated minutes:** 40.

**Outcomes:** Learners can:
1. Define a target user, real alternative, category frame, outcome, and differentiator.
2. Compare two category frames and their competitive implications.
3. Support a positioning claim with evidence and one limitation.

**Opening example:** Northstar can position around “AI-powered logistics” or around reliable, flexible delivery. The first emphasizes a tool category; the second makes customer outcome and real alternatives central.

**Business lens:** Positioning chooses the buyer, need, category, alternatives, and reason to believe. Category selection changes competitors, expectations, price comparisons, and adoption barriers.

**Technical lens:** Capabilities, integrations, reliability, and switching costs support or constrain the promise. Technical novelty is not itself a durable market position.

**Minimal worked example — why:** Use: “For [buyer] with [need], [offering] is a [category/frame] that delivers [outcome], unlike [real alternative], because [evidence].” Naming the status quo or manual workaround often reveals the actual competitor and prevents unsupported superiority claims.

**Progressive exercise:**
1. **Guided:** Complete a positioning canvas for a supplied offering.
2. **Variation:** Reframe the category and record changes in alternatives, buyers, and proof requirements.
3. **Transfer:** Submit two positioning frames, a recommended choice, supporting evidence, and a counter-position.

**Common misconception → self-check:** “Positioning is a slogan or feature list.” Check whether a real alternative, target beneficiary, outcome, and evidence are explicit.

**Failure/negative modes:** Category-washing; unsupported superiority; ignoring non-consumption or the status quo; technical claims mistaken for customer value; excluding affected user segments.

**Evidence options:** **Business:** positioning canvas and alternative/category comparison. **Technical:** capability-and-proof matrix linking claims to reliability, integration, and switching evidence.

**Assessment bank (9; sample 5):** Q1 recall: list positioning-canvas fields; Q2 comprehension: distinguish category from differentiator; Q3 application: identify a real alternative; Q4 application: rewrite a feature-led position; Q5 application: compare two category frames; Q6 analysis: evaluate a differentiation claim; Q7 failure: recognise category-washing; Q8 artifact critique: find an unsupported proof point; Q9 transfer: defend a position while naming its limitation.

**Sources:** Rumelt for strategic diagnosis and coherent action; established positioning and competitive-strategy texts. **Currency review:** refresh competitor, category, and market examples; treat vendor positioning as a claim to analyse.

### ST-301-16 — 16. Value Propositions, Business Models, and Unit Economics

**Prerequisites:** ST-301-15. **Estimated minutes:** 45.

**Outcomes:** Learners can:
1. Define value for at least two stakeholders and connect it to a business model.
2. Calculate contribution per unit with fixed and variable costs separated.
3. Run one sensitivity check and identify evidence needed to validate the model.

**Opening example:** Meridian’s copilot saves five minutes per request but adds human verification, integration, support, and expected rework. Handle-time savings alone do not establish value or viable economics.

**Business lens:** Value propositions concern beneficiary outcomes and willingness to adopt or pay; business models describe value capture, cost to serve, partners, and incentives.

**Technical lens:** Variable compute, integration, storage, support, and failure/rework costs scale differently. Quality and human-review requirements are economic design constraints, not afterthoughts.

**Minimal worked example — why:** For one resolved request, assigned value/price is 100; variable service cost 55, variable technical cost 20, and expected failure/rework cost 10. Contribution is 15 before fixed costs. Changing verification time or failure rate can erase it, which is why sensitivity and segment-level views matter.

**Progressive exercise:**
1. **Guided:** Classify supplied value, revenue, fixed-cost, and variable-cost drivers.
2. **Variation:** Change adoption, verification time, and failure rate; recalculate contribution.
3. **Transfer:** Build a one-page value/business-model canvas and unit-economics model with assumptions and evidence status.

**Common misconception → self-check:** “Unit economics equals total company profitability, and automation savings always scale.” Separate fixed from variable costs and include adoption, human review, support, and rework.

**Failure/negative modes:** Cherry-picked pilot economics; omitted labour or failure costs; averages hiding unequal segments; incentives that reward unsafe volume; vendor prices treated as stable facts.

**Evidence options:** **Business:** value proposition, business-model canvas, and contribution/sensitivity model. **Technical:** cost-driver model linked to usage, quality, support, and architecture telemetry.

**Assessment bank (9; sample 5):** Q1 recall: distinguish fixed and variable cost; Q2 comprehension: define contribution per unit; Q3 numeric: calculate contribution; Q4 application: identify a missing human-review cost; Q5 numeric/application: perform a sensitivity change; Q6 analysis: compare value for two stakeholders; Q7 failure: recognise automation-savings overclaim; Q8 artifact critique: find hidden segment averages or fixed-cost confusion; Q9 transfer: assess whether evidence supports scaling economics.

**Sources:** Rumelt for value and coherent strategy; established managerial-economics and business-model texts. **Currency review:** refresh pricing, vendor-cost, and market examples; independently verify calculations.

### ST-301-17 — 17. Service Blueprints and Socio-Technical Architecture

**Prerequisites:** ST-301-16. **Estimated minutes:** 45.

**Outcomes:** Learners can:
1. Produce a blueprint showing user actions, frontstage/backstage work, handoffs, and supporting technology.
2. Assign socio-technical responsibilities and at least one failure/escalation path.
3. Explain how the blueprint changes a business or technical design decision.

**Opening example:** An Aster patient sees a reminder, but safe delivery depends on coordinator verification, consent, current guidance, and an escalation route. The visible message is only the tip of the service system.

**Business lens:** Blueprints connect experience to channels, human work, policies, handoffs, service measures, and accountability—including invisible labour.

**Technical lens:** The same artifact maps applications, data provenance, permissions, integrations, monitoring, and degraded operation. Architecture diagrams alone omit the human service around them.

**Minimal worked example — why:** Above the line of visibility, the patient receives a message. Below it, a coordinator checks provenance, an assistant drafts, a policy source supplies current guidance, and low confidence routes to a human. This exposes why a “send message” feature is unsafe without verification and escalation.

**Progressive exercise:**
1. **Guided:** Complete a happy-path blueprint from a supplied service fragment.
2. **Variation:** Inject stale data and component unavailability; add detection, fallback, and ownership.
3. **Transfer:** Deliver a selected-case blueprint with front/backstage work, socio-technical responsibilities, measures, and two failure paths.

**Common misconception → self-check:** “A blueprint is a UX journey, and an architecture diagram is enough.” Check for human work, handoffs, policy, data/control support, failure behaviour, and named accountability.

**Failure/negative modes:** Invisible labour; unowned escalation; inaccessible channels; automation accountability gaps; fallback that bypasses safety or privacy controls.

**Evidence options:** **Business:** service blueprint with journey, workload, policy, and ownership evidence. **Technical:** socio-technical blueprint with data/control flow, permissions, monitoring, and escalation tests.

**Assessment bank (9; sample 5):** Q1 recall: identify blueprint layers; Q2 comprehension: distinguish user journey from full service blueprint; Q3 application: map a frontstage/backstage interaction; Q4 application: assign an escalation owner; Q5 application: design a degraded path; Q6 analysis: resolve a service/architecture mismatch; Q7 failure: recognise invisible labour or accountability gaps; Q8 artifact critique: find an unsafe fallback; Q9 transfer: explain how blueprint evidence changes a design decision.

**Sources:** Established service-blueprinting and socio-technical systems literature; Leveson for control and safety connections. **Currency review:** refresh accessibility, regulatory, and sector-specific examples with appropriate reviewers.

### ST-301-18 — 18. Pre-Mortems and Early Negative-Outcome Planning

**Prerequisites:** ST-301-17. **Estimated minutes:** 45.

**Outcomes:** Learners can:
1. Facilitate a pre-mortem that develops specific, plausible failure scenarios rather than generic risk labels.
2. Convert prioritised scenarios into preventive, detective, and corrective controls with owners and triggers.
3. Change at least one option or decision and record residual risk.

**Opening example:** Imagine it is six months after Northstar’s copilot launch and the project has failed: cost pressure normalised stale inventory, leading to expensive expediting and an unsafe route recommendation.

**Business lens:** Pre-mortems examine incentives, authority, affected parties, adoption, and organisational failure—not only technical faults. They must be psychologically safe enough to surface inconvenient concerns.

**Technical lens:** Teams trace failure chains across data, models, interfaces, human review, and operations. Controls need detection thresholds, escalation, recovery, and evidence.

**Minimal worked example — why:** For “stale inventory → expedite → unsafe recommendation,” use a freshness check (preventive), audit sampling (detective), and stop/escalate procedure (corrective). Assign the safety owner, set a staleness trigger, and change the decision from autonomous action to bounded recommendation. A fear list without these changes has not influenced design.

**Progressive exercise:**
1. **Guided:** Expand one supplied failure headline into actor, mechanism, harm, and affected party.
2. **Variation:** Prioritise scenarios and attach control type, owner, trigger, and residual risk.
3. **Transfer:** Deliver a pre-mortem register showing at least three scenarios, controls/owners/triggers, and two explicit decision changes.

**Common misconception → self-check:** “A pre-mortem is a risk list or a blame exercise.” Check that every priority scenario has an owner, trigger, control, and resulting decision or explicitly accepted residual risk.

**Failure/negative modes:** Generic fears; control theatre; no authority to act; hidden residual risk; retaliation against contributors; proceeding despite an uncontrolled critical harm.

**Evidence options:** **Business:** facilitated pre-mortem record and decision/risk register with accountable owners. **Technical:** failure-chain analysis, control matrix, trigger thresholds, and test/rollback evidence.

**Assessment bank (9; sample 5):** Q1 recall: state the pre-mortem premise; Q2 comprehension: distinguish preventive/detective/corrective controls; Q3 application: develop a specific failure chain; Q4 application: assign control owner and trigger; Q5 application: select a decision change; Q6 analysis: prioritise scenarios by harm and controllability; Q7 failure: recognise control theatre or blame; Q8 artifact critique: find risks lacking owners/triggers; Q9 transfer: judge whether residual risk is acceptable and visibly accepted.

**Sources:** Klein for the pre-mortem method; Leveson for system safety and controls. **Currency review:** have qualified reviewers check case-specific legal, regulatory, and safety claims; the method does not establish legal compliance.

### NP3 — Nano-project: Decision and Risk Brief

**Purpose:** Demonstrate a connected strategic, technical, and negative-outcome decision.

**Required core:** Three-option scenario evaluation with one real option; an evidence-based Wardley Map with two perspectives and limitations; one positioning canvas; a small unit-economics sensitivity; one service/socio-technical blueprint; and a pre-mortem register with controls, owners, triggers, residual risks, and decision changes.

- **Business evidence option:** Two-page investment/positioning brief and facilitated risk register.
- **Technical evidence option:** Wardley/dependency map, blueprint, and control/trigger specification linked to test evidence.
- **Review checklist:** Map complements a causal model; at least one pre-mortem finding changes the design; commoditisation is treated as a hypothesis; numeric assumptions are visible.

## 5. Level 401 — Expert Delivery

**Level intuition:** A strategy is real only when ownership, incentives, controls, feedback, and evolution are designed to operate.

### ST-401-19 — 19. Controls, Safety Cases, and Graceful Degradation

**Prerequisites:** ST-301-18. **Estimated minutes:** 45.

**Outcomes:** Learners can:
1. Define a critical failure claim and link it to controls and operating evidence in a simple safety case.
2. Design a degraded mode that preserves essential service and accountability.
3. Test one control bypass or common-mode failure and specify recovery.

**Opening example:** Aster’s assistant becomes unavailable or uncertain. The service must not silently skip urgent follow-up or allow an unreviewed draft to become a final care action.

**Business lens:** A safety case communicates claims, evidence, assumptions, owners, and residual risk to decision-makers. Graceful degradation is an operating-model commitment, not only an engineering feature.

**Technical lens:** Layered preventive/detective/corrective controls, least privilege, validation, audit, and fallback work together. Independent controls reduce common-mode failure risk.

**Minimal worked example — why:** Claim: “No unreviewed draft becomes a final action.” Evidence: permission enforcement, human approval, audit logs, and scenario tests. If the assistant fails, route to the standard manual queue with visible backlog ownership. The claim is credible because argument, control, evidence, and fallback connect.

**Progressive exercise:**
1. **Guided:** Complete a claim–control–evidence table for a supplied hazard.
2. **Variation:** Disable one control and design detection, degraded operation, and recovery.
3. **Transfer:** Produce a one-page safety-case fragment and degraded-mode runbook for the selected case.

**Common misconception → self-check:** “More controls automatically means safe, and fallback means full functionality.” Test a single bypass and ask whether essential service, monitoring, and accountability survive.

**Failure/negative modes:** Common-mode controls; alert fatigue; unaudited fallback; compliance theatre; silent bypass; recovery that recreates the original hazard.

**Evidence options:** **Business:** safety argument, ownership, residual-risk acceptance, and operational runbook. **Technical:** control architecture, failure-injection results, audit design, and recovery test.

**Assessment bank (9; sample 5):** Q1 recall: list safety-case elements; Q2 comprehension: distinguish control layers; Q3 application: link a claim to evidence; Q4 application: design a degraded mode; Q5 application: define recovery ownership; Q6 analysis: evaluate common-mode failure; Q7 failure: recognise compliance theatre; Q8 artifact critique: find an unaudited bypass; Q9 transfer: assess whether essential service and accountability survive failure.

**Sources:** Leveson for system safety and safety cases; Klein for pre-mortem connections. **Currency review:** verify any cited standard, certification, or regulatory statement against current primary sources; course completion confers no certification.

### ST-401-20 — 20. Metrics, Leading Indicators, and Feedback Governance

**Prerequisites:** ST-401-19. **Estimated minutes:** 40.

**Outcomes:** Learners can:
1. Define an outcome metric, leading indicator, and guardrail for one design.
2. Specify source, owner, frequency, limitations, and a trigger-linked action for each.
3. Diagnose how a metric could change behaviour or displace harm.

**Opening example:** Meridian’s average resolution speed improves while rework and unfair exception handling rise. The dashboard reports success because the metric and governance reward the wrong behaviour.

**Business lens:** Lagging outcomes show results; leading indicators may provide earlier warning; guardrails constrain harm. Governance assigns who interprets signals and changes policy.

**Technical lens:** Metric quality depends on event definitions, provenance, identity, sampling, freshness, and missing data. More telemetry does not repair a poorly chosen target.

**Minimal worked example — why:** Pair “requests resolved correctly” (lagging outcome) with “evidence completeness at first review” (candidate leading indicator), plus speed, rework, and fairness guardrails. A trigger sends material guardrail breach to a named owner. This works only if the leading relationship is tested, not assumed.

**Progressive exercise:**
1. **Guided:** Classify supplied metrics as outcome, leading, or guardrail.
2. **Variation:** Show how teams could game one metric and redesign the metric set/governance.
3. **Transfer:** Deliver a metric tree and governance cards with source, owner, cadence, limitation, trigger, and action.

**Common misconception → self-check:** “More metrics are always better, and a leading indicator proves causation.” Check the behaviour each metric induces and the evidence for its predictive relationship.

**Failure/negative modes:** Vanity metrics; target gaming; surveillance; stale or manipulated data; averaged inequity; alerts without authority or action.

**Evidence options:** **Business:** metric tree, incentive analysis, and governance charter. **Technical:** dashboard/telemetry specification with data-quality tests, guardrails, and alert-runbook links.

**Assessment bank (9; sample 5):** Q1 recall: distinguish leading, lagging, and guardrail metrics; Q2 comprehension: identify a governance owner; Q3 application: construct a balanced metric set; Q4 application: define a trigger/action pair; Q5 application: diagnose a data-quality limitation; Q6 analysis: evaluate a metric-induced behaviour; Q7 failure: recognise Goodhart-style gaming; Q8 artifact critique: find an alert with no action or owner; Q9 transfer: test whether a leading indicator has supporting evidence.

**Sources:** Meadows for feedback and leverage; Leveson for operational learning; established performance-measurement literature. **Currency review:** refresh metric definitions, benchmarks, and privacy expectations; do not present candidate indicators as validated universally.

### ST-401-21 — 21. Organisational Systems, Incentives, and Team Design

**Prerequisites:** ST-401-20. **Estimated minutes:** 45.

**Outcomes:** Learners can:
1. Map decision rights, incentives, information flows, and team dependencies for a service.
2. Diagnose at least one local-optimisation or accountability failure.
3. Propose a team/operating change with measures, escalation, and a review trigger.

**Opening example:** Northstar depots are measured on local utilisation while carriers absorb delay and customers experience network unreliability. The org chart looks clear, but incentives reward hoarding and handoff.

**Business lens:** Organisation design allocates authority, information, resources, risk, and recognition. Monetary bonuses are only one incentive; workload, status, and fear also shape behaviour.

**Technical lens:** Team boundaries influence ownership of interfaces, data, operational response, and technical debt. Reorganisation without changing decision rights can create new integration toil.

**Minimal worked example — why:** Replacing a depot utilisation target with a shared network outcome alone may not help if depots still lack data or authority. Combine shared measures, cross-depot information, and explicit exception decision rights; incentives are interconnections, not just org-chart boxes.

**Progressive exercise:**
1. **Guided:** Complete a decision-rights and incentive map for a supplied team conflict.
2. **Variation:** Move one decision or team boundary and trace new dependencies and failure modes.
3. **Transfer:** Produce a team charter with purpose, decision rights, interfaces, measures, escalation, and review trigger.

**Common misconception → self-check:** “The org chart is the operating system, and incentives are only money.” Observe actual decisions under conflict and include information, authority, workload, and risk.

**Failure/negative modes:** Local optimisation; blame shifting; unclear escalation; team boundaries that increase toil; surveillance or retaliation; change that hides accountability.

**Evidence options:** **Business:** incentive/decision-rights map and team charter. **Technical:** ownership/interface map with operational escalation and dependency measures.

**Assessment bank (9; sample 5):** Q1 recall: list team-design dimensions; Q2 comprehension: distinguish authority from responsibility; Q3 application: map an incentive conflict; Q4 application: diagnose local optimisation; Q5 application: redesign a decision right; Q6 analysis: compare org-chart and incentive interventions; Q7 failure: recognise blame shifting; Q8 artifact critique: find an interface without an owner; Q9 transfer: evaluate a charter against observed behaviour.

**Sources:** Senge and Checkland for organisational learning and human activity; Meadows for incentives/feedback; established organisation-design texts. Foundational; review employee-relations and privacy implications in delivery context.

### ST-401-22 — 22. Adoption, Change, Policy, and Operating Models

**Prerequisites:** ST-401-21. **Estimated minutes:** 45.

**Outcomes:** Learners can:
1. Analyse adoption across workflow, capability, trust, incentives, and accessibility.
2. Align policy, process, training, support, and technical operation around one change.
3. Define adoption measures and a trigger for correcting unintended consequences.

**Opening example:** Aster’s summary tool saves time in a pilot clinic but creates verification work in another. Mandating deployment would treat a reasonable workflow concern as a training problem.

**Business lens:** Adoption is a change in work, relationships, policy, and risk—not a download event. Operating models assign ongoing ownership, funding, support, and decision rights.

**Technical lens:** Identity, permissions, integrations, data quality, support, and monitoring must match actual work. Shadow tools and workarounds are feedback about the design.

**Minimal worked example — why:** Early usefulness can reinforce trust and use, while extra verification can reinforce workarounds and stale data. A bounded cohort, workflow redesign, policy update, and support owner address both loops; training alone cannot remove a structural burden.

**Progressive exercise:**
1. **Guided:** Map the adoption journey and operating responsibilities for a supplied change.
2. **Variation:** Represent a resistant stakeholder whose concern is valid and revise the change.
3. **Transfer:** Deliver an adoption/operating plan with policy, process, training, support, measures, and correction triggers.

**Common misconception → self-check:** “Resistance means ignorance, and training solves policy mismatch.” Identify the reasonable incentive or workflow reason and test whether the design addresses it.

**Failure/negative modes:** Coercion; shadow IT; unfunded support; policy lag; inaccessible rollout; adoption metrics that hide coercion or unequal burden.

**Evidence options:** **Business:** adoption impact assessment, policy/change plan, and operating-model charter. **Technical:** rollout/dependency plan with identity, support, telemetry, and workaround monitoring.

**Assessment bank (9; sample 5):** Q1 recall: list adoption/operating-model dimensions; Q2 comprehension: distinguish deployment from adoption; Q3 application: diagnose a workflow barrier; Q4 application: align policy and training; Q5 application: assign ongoing support ownership; Q6 analysis: compare mandate with participative redesign; Q7 failure: recognise unreasonable “resistance = ignorance” framing; Q8 artifact critique: find unfunded support or policy lag; Q9 transfer: evaluate a correction trigger for unintended burden.

**Sources:** Checkland and Senge for human activity and learning; established change-management and operating-model texts. **Currency review:** refresh sector policy, employee, accessibility, and regulatory examples before delivery.

### ST-401-23 — 23. Roadmapping from Novel Solution to Commodity

**Prerequisites:** ST-401-22. **Estimated minutes:** 50.

**Outcomes:** Learners can:
1. Create novel-service, custom-differentiation, productisation, and possible-commodity hypotheses with evidence needs.
2. Define signposts, decision triggers, and at least two alternative evolution paths.
3. Align investment and architecture with where differentiation may persist or move.

**Opening example:** Northstar tracking begins as a novel feature and may become standard. Differentiation might move to carrier collaboration—or persist in trusted service, regulation, integration, or a profitable niche.

**Business lens:** A roadmap is a set of conditional bets, not a promise that every offering passes through identical stages. Signposts include adoption, alternatives, price/cost, standards, switching costs, and margin.

**Technical lens:** Reusable components, open interfaces, modular architecture, and portability can support productisation or reduce lock-in. Excess customisation can also preserve value where standardisation would erase it.

**Minimal worked example — why:** Use now/next/later branches: pilot the novel service; productise repeated needs if evidence supports them; if alternatives and price convergence appear, choose partner/commodity efficiency or move differentiation; if trust or niche needs persist, remain custom. Each transition has evidence and a reversible next decision.

**Progressive exercise:**
1. **Guided:** Place supplied components into evolution hypotheses and attach evidence.
2. **Variation:** Remove the commodity assumption and create distinct “standardises” and “remains differentiated” futures.
3. **Transfer:** Deliver a conditional roadmap with signposts, owners, investment choices, architecture implications, and exit/continuation branches.

**Common misconception → self-check:** “Commodity is the inevitable endpoint, and a Wardley position supplies a date.” Require observable evidence for every transition and an explicit remain-differentiated branch.

**Failure/negative modes:** Premature standardisation; over-customisation; vendor lock-in; deterministic forecasts; roadmap promises without evidence gates; neglecting regulation, trust, and service quality.

**Evidence options:** **Business:** scenario roadmap with market signposts, investment branches, and margin evidence. **Technical:** evolution/dependency roadmap with modularity, portability, standards, and migration triggers.

**Assessment bank (9; sample 5):** Q1 recall: name the four evolution hypotheses; Q2 comprehension: distinguish stage hypothesis from dated promise; Q3 application: attach evidence to a stage; Q4 application: define a signpost/trigger; Q5 application: design an alternative path; Q6 analysis: compare standardise with remain-differentiated futures; Q7 failure: recognise inevitable-commoditisation reasoning; Q8 artifact critique: find an ungated investment; Q9 transfer: assess whether architecture and investment match the roadmap branches.

**Sources:** Wardley for evolution hypotheses; Rumelt for coherent strategic action; shared case-pack evolution model. **Currency review:** refresh standards, alternatives, vendor offerings, price/cost trends, and switching evidence at each roadmap review.

### ST-401-24 — 24. Portfolio Choices: Build, Buy, Partner, or Sunset

**Prerequisites:** ST-401-23. **Estimated minutes:** 45.

**Outcomes:** Learners can:
1. Evaluate build, buy, partner, and sunset choices using strategic value, economics, risk, and reversibility.
2. Assess dependencies, concentration, lock-in, and exit requirements.
3. Produce a decision record with an owner and review/exit trigger.

**Opening example:** Meridian’s document assembly is becoming common while policy interpretation and customer relationships remain differentiating. Buying commodity case management may make sense while building every component would not.

**Business lens:** Portfolio choices allocate scarce investment and determine where the organisation needs control, differentiation, partnership, or withdrawal. “Sunset” can be a responsible value choice, not failure.

**Technical lens:** Choices affect interoperability, data portability, operational dependency, security, and exit cost. Purchase price alone omits integration, migration, support, and concentration risk.

**Minimal worked example — why:** Build when a capability is differentiating and the organisation can operate it; buy when it is common and switching is manageable; partner when shared capability needs explicit governance; sunset when value no longer justifies risk and cost. The rationale matters more than a weighted score that hides these judgements.

**Progressive exercise:**
1. **Guided:** Classify supplied portfolio components and justify each choice.
2. **Variation:** Simulate partner failure or adverse term changes and design exit/continuity.
3. **Transfer:** Deliver a build/buy/partner/sunset decision record with evidence, dependencies, economics, risks, owner, and review/exit triggers.

**Common misconception → self-check:** “Buying is always cheaper, and sunsetting always means failure.” Compare whole-life cost, strategic control, risk, reversibility, and exit—not price alone.

**Failure/negative modes:** Hidden lock-in; partner concentration; zombie systems; weighted-score false precision; unplanned data migration; sunset that strands users.

**Evidence options:** **Business:** portfolio investment brief with whole-life economics and stakeholder impact. **Technical:** architecture decision record with dependency, security, portability, exit, and continuity analysis.

**Assessment bank (9; sample 5):** Q1 recall: define build/buy/partner/sunset; Q2 comprehension: distinguish price from whole-life cost; Q3 application: select and justify a portfolio choice; Q4 application: identify lock-in; Q5 application: design an exit trigger; Q6 analysis: compare control and reversibility trade-offs; Q7 failure: recognise weighted-score false precision; Q8 artifact critique: find an unowned dependency or stranded-user risk; Q9 transfer: defend a sunset or partner choice under challenge.

**Sources:** Wardley for component evolution; Rumelt for focus and trade-offs; established procurement and architecture-decision practices. **Currency review:** recheck vendor pricing, terms, security, viability, and alternatives at the actual decision point.

### NP4 — Nano-project: Operated Strategy Review

**Purpose:** Demonstrate that a chosen design can be operated, governed, adopted, and revisited.

**Required core:** One safety-case fragment and degraded mode; one metric tree with governance triggers; one incentive/team map; one adoption/operating plan; one conditional evolution roadmap; and one build/buy/partner/sunset decision record.

- **Business evidence option:** Operating and investment review with owners, incentives, adoption impacts, and portfolio rationale.
- **Technical evidence option:** Control/runbook specification, telemetry and governance design, dependency map, and exit test.
- **Review checklist:** Every critical risk has an owner and trigger; metrics include guardrails; adoption burdens are visible; the roadmap includes a non-commodity future and an exit/continuation decision.

## 6. PhD — Research & Capstone

**Level intuition:** Make the inquiry, evidence, model limits, and value choices explicit enough to survive independent challenge.

### ST-PHD-25 — 25. Research Methods and Evidence in Systems Inquiry

**Prerequisites:** ST-401-24 and NP4. **Estimated minutes:** 40.

**Outcomes:** Learners can:
1. Formulate an answerable systems-inquiry question with construct, boundary, and intended decision.
2. Design a proportionate mixed-method evidence plan with triangulation and disconfirming evidence.
3. Critique bias, validity, provenance, and limits in a supplied evidence set.

**Opening example:** Two Aster clinics report that an assistant saves time. One uses self-report; the other uses timestamps and also measures verification work. The apparent conflict may be measurement differences rather than a simple yes/no result.

**Business lens:** Evidence includes operational data, interviews, observation, documents, and stakeholder values. Sampling and power affect whose experience becomes visible.

**Technical lens:** Study design must address data provenance, metric validity, baselines/comparisons, missingness, confounding, and reproducibility. More data does not automatically mean better evidence.

**Minimal worked example — why:** For “the assistant reduces coordination time,” define coordination time, baseline/comparison, data source, included work, confounders, and negative cases. Triangulating timestamps with staff and patient accounts tests both magnitude and meaning; the claim remains bounded by the study design.

**Progressive exercise:**
1. **Guided:** Build an evidence ladder for a supplied claim, labelling source and inference strength.
2. **Variation:** Reconcile two conflicting studies and identify bias or construct differences.
3. **Transfer:** Produce a selected-case research/evidence plan with question, methods, sampling, ethics, analysis, disconfirming evidence, and claim limits.

**Common misconception → self-check:** “More data is better evidence, and qualitative evidence is mere anecdote.” State construct, sampling, comparison, collection method, and possible disconfirmation for each source.

**Failure/negative modes:** Cherry-picking; causal overclaim; vendor evidence treated as neutral; intrusive data collection; excluding affected groups; irreproducible analysis.

**Evidence options:** **Business:** triangulated inquiry brief with stakeholder sampling and value/ethics analysis. **Technical:** study protocol with data provenance, metric definitions, analysis plan, and reproducibility notes.

**Assessment bank (9; sample 5):** Q1 recall: define construct and triangulation; Q2 comprehension: distinguish data volume from evidence strength; Q3 application: select a method for an inquiry question; Q4 application: design a disconfirming check; Q5 application: diagnose sampling bias; Q6 analysis: reconcile conflicting evidence; Q7 failure: recognise causal overclaim or vendor bias; Q8 artifact critique: find missing provenance/ethics; Q9 constructed response: defend an evidence plan and its limits using a reviewer checklist.

**Sources:** Checkland for systems inquiry; Sterman for model/data interpretation; established qualitative, quantitative, and mixed-methods research texts. **Currency review:** refresh research-ethics, privacy, and reproducibility expectations for the delivery context.

### ST-PHD-26 — 26. Simulation, System Dynamics, and Model Limits

**Prerequisites:** ST-PHD-25. **Estimated minutes:** 45.

**Outcomes:** Learners can:
1. Specify a small stock/flow model with explicit equations, parameters, boundaries, and delays.
2. Compare baseline and intervention behaviour through sensitivity analysis.
3. Evaluate structural and behavioural validity and communicate model limits.

**Opening example:** A Northstar model predicts that adding vehicles reduces delays, but holds demand and driver behaviour fixed. Its reassuring result may say more about omitted feedback than about the future.

**Business lens:** Simulation supports policy comparison and assumption challenge. It should expose trade-offs and uncertainty rather than manufacture a single forecast.

**Technical lens:** Stocks, flows, parameters, initial conditions, and delays must be represented explicitly. Validation includes structure, extreme conditions, behaviour, sensitivity, and data provenance.

**Minimal worked example — why:** Let backlog next period equal current backlog plus arrivals minus completions. With backlog 50, arrivals 12, and completions 10, it becomes 52. Raising completions to 13 reduces backlog only if arrivals remain 12; induced demand or delayed hiring can change the result. Simulation explores consequences of assumptions; it does not prove them.

**Progressive exercise:**
1. **Guided:** Complete a supplied stock/flow equation and run a baseline.
2. **Variation:** Change one parameter and one delay; record sensitivity and behaviour-mode changes.
3. **Transfer:** Deliver a small selected-case model, baseline/intervention comparison, sensitivity table, validation checks, and limitations note.

**Common misconception → self-check:** “Simulation is a forecast, and calibration makes a model valid.” Test extreme conditions, structural assumptions, sensitivity, and whether the model reproduces behaviour for the right reasons.

**Failure/negative modes:** False precision; unsupported parameters; omitted feedback; calibration hiding structural error; using model output to conceal value judgements or shift harm.

**Evidence options:** **Business:** policy-scenario brief with assumptions, sensitivity, and decision limits. **Technical:** readable model/equations, test runs, validation evidence, and reproducibility package.

**Assessment bank (9; sample 5):** Q1 recall: identify stocks, flows, parameters, and delays; Q2 comprehension: distinguish simulation from forecast; Q3 numeric: calculate a stock update; Q4 application: design an intervention run; Q5 application: perform a sensitivity check; Q6 analysis: evaluate an omitted-feedback critique; Q7 failure: recognise calibration-overclaim; Q8 artifact critique: find false precision or missing extreme-condition tests; Q9 constructed response: defend model usefulness and limits.

**Sources:** Sterman for system dynamics and model validation; Meadows for stocks and feedback. Foundational concepts; **currency review:** verify any simulator/software version and reproduce numeric examples with the selected implementation.

### ST-PHD-27 — 27. Anticipatory Governance and Negative Externalities

**Prerequisites:** ST-PHD-26. **Estimated minutes:** 40.

**Outcomes:** Learners can:
1. Identify negative externalities and affected parties, including non-users and future stakeholders.
2. Design anticipatory governance with participation, controls, owners, triggers, and appeal/remedy.
3. Evaluate residual harm and explain when a design should change or stop.

**Opening example:** Meridian resolves requests faster by shifting documentary work to customers, or Northstar’s carrier ranking systematically disadvantages smaller partners. The organising firm benefits while others bear costs.

**Business lens:** Anticipation asks who benefits, who bears risk, who has voice, and who can seek remedy before lock-in. Legal compliance is a floor of evidence, not the whole ethical analysis.

**Technical lens:** Auditability, consent, access controls, disparity monitoring, appeal paths, and rollback make governance operational. Logs alone do not provide fairness or accountability.

**Minimal worked example — why:** For smaller-carrier exclusion, map the harm mechanism, then add contract/access review, disparity monitoring, an appeal route, and a named owner. A disparity trigger changes pilot scope or ranking policy. Governance changes design because affected parties and remedy are built in early.

**Progressive exercise:**
1. **Guided:** Map benefits, harms, and affected parties for a supplied scenario.
2. **Variation:** Let an affected-party representative challenge the proposed control and remedy.
3. **Transfer:** Deliver an anticipatory governance plan with externalities, participation, controls/owners/triggers, appeal/remedy, residual harm, and stop conditions.

**Common misconception → self-check:** “Compliance means ethical acceptance, and externalities are someone else’s problem.” Name who bears cost without equivalent benefit, voice, or remedy.

**Failure/negative modes:** Token participation; harm displacement; regulatory lag; unactionable thresholds; inaccessible remedy; governance used to legitimate a predetermined launch.

**Evidence options:** **Business:** impact/externality assessment with participation, remedy, and accountability record. **Technical:** audit/monitoring/appeal design with disparity tests, triggers, and rollback evidence.

**Assessment bank (9; sample 5):** Q1 recall: define externality and anticipatory governance; Q2 comprehension: distinguish compliance from ethical acceptability; Q3 application: identify an affected non-user; Q4 application: design an appeal/remedy path; Q5 application: set an owner and trigger; Q6 analysis: evaluate harm displacement; Q7 failure: recognise token participation; Q8 artifact critique: find a residual harm without stop conditions; Q9 constructed response: defend governance trade-offs and residual risk.

**Sources:** Leveson and Klein for safety/negative-outcome reasoning; established economics-of-externalities and responsible-innovation/anticipatory-governance literature. **Currency review:** qualified reviewers must check current law, regulation, and sector guidance; this lesson is not legal advice.

### ST-PHD-28 — 28. Standards, Platforms, and the Economics of Commoditisation

**Prerequisites:** ST-PHD-27. **Estimated minutes:** 40.

**Outcomes:** Learners can:
1. Analyse how standards and platforms change interoperability, substitution, bargaining power, and cost.
2. Evaluate lock-in and where value may accumulate as components evolve.
3. Recommend a posture with evidence, alternatives, and a non-commoditisation scenario.

**Opening example:** A common Northstar tracking interface lowers integration cost and makes tracking easier to replace, while a platform may gain advantage through data, network effects, or switching costs. Custom exception coordination may retain value.

**Business lens:** Standards can enable competition and adoption but also create governance and lowest-common-denominator issues. Platforms can reduce costs while concentrating power and capturing value.

**Technical lens:** Interoperability, modularity, data portability, identity, and dependency design shape substitution and lock-in. A standard interface does not guarantee behavioural compatibility or easy exit.

**Minimal worked example — why:** A standard API can reduce integration cost and increase substitutability, compressing margin for undifferentiated tracking. The same change may increase total ecosystem value. Keeping service logic portable and differentiating coordination preserves options; commoditisation changes value distribution rather than following an inevitable law.

**Progressive exercise:**
1. **Guided:** Annotate a supplied map with standard, platform, and substitution effects.
2. **Variation:** Introduce standards fragmentation or adverse platform-term changes and revise the posture.
3. **Transfer:** Produce a standards/platform analysis with winners/losers, lock-in controls, economic implications, alternatives, and counter-scenario.

**Common misconception → self-check:** “Standards are always good, platforms always commoditise everything, and commoditisation is universal.” Identify winners, losers, dependencies, and a plausible persistent-differentiation case.

**Failure/negative modes:** Lock-in; concentrated dependency; lowest-common-denominator standards; premature abstraction; ignored data portability; economic claims based only on vendor assertions.

**Evidence options:** **Business:** ecosystem/value-capture analysis with bargaining power and counter-scenarios. **Technical:** interoperability/portability assessment with dependency and exit evidence.

**Assessment bank (9; sample 5):** Q1 recall: distinguish standard, platform, and commodity pressure; Q2 comprehension: explain substitution versus lock-in; Q3 application: analyse a standard’s cost effect; Q4 application: identify platform bargaining power; Q5 application: design a portability control; Q6 analysis: compare ecosystem value with firm value capture; Q7 failure: recognise inevitable-commoditisation reasoning; Q8 artifact critique: find an unsupported vendor/economic claim; Q9 constructed response: defend a posture under a counter-scenario.

**Sources:** Wardley for evolution context; established standards, platform-economics, and industrial-organisation literature. **Currency review:** verify current standards, platform terms/pricing, implementations, and market evidence immediately before use.

### NP5 — Nano-project: Evidence and Model Critique Memo

**Prerequisites:** ST-PHD-25 through ST-PHD-28.

**Purpose:** Demonstrate research judgement and model/governance limits before independent capstone work.

**Required core:** A two-page memo containing one answerable inquiry question; an evidence plan and source-quality assessment; a small system-dynamics model or model critique with sensitivity/validation limits; one externality/governance analysis; and one standards/platform counter-scenario.

- **Business evidence option:** Triangulated evidence and governance brief with stakeholder values and residual harm.
- **Technical evidence option:** Reproducible model/validation note and interoperability/dependency critique.
- **Review checklist:** Claims are bounded by method; disconfirming evidence is sought; model output is not called a forecast; affected parties and a non-commodity future remain visible.

### ST-PHD-29 — 29. Capstone Design Studio and Proposal Defence

**Prerequisites:** ST-PHD-28; NP5 complete. **Estimated minutes:** 45.

**Outcomes:** Learners can:
1. Assemble a capstone proposal covering every required dossier dimension.
2. Defend the problem frame, option choice, strongest counterargument, risk control, and decision-changing evidence in 10 minutes.
3. Revise the proposal through a traceable review-and-response log.

**Opening example:** A learner presents three options that are all copilot variants. Studio reviewers ask for genuinely different mechanisms and for evidence that would change the preferred choice.

**Business lens:** The defence tests strategic coherence, stakeholder value, feasibility, and willingness to expose uncertainty—not sales polish.

**Technical lens:** Reviewers test whether the problem model, architecture, controls, measures, and evolution claims connect and whether artifacts are assessable.

**Minimal worked example — why:** Replace “copilot A/B/C” with process redesign, platform partnership, and a staged service pilot. Then link each to the same problem-system evidence and evaluation criteria. The defence becomes a test of reasoning because alternatives and counterevidence are real.

**Progressive exercise:**
1. **Guided:** Audit a supplied proposal against the capstone checklist and repair two gaps.
2. **Variation:** Respond to a constructive hostile challenge on boundary, option difference, or residual risk.
3. **Transfer:** Deliver the 10-minute proposal defence and submit a revision log recording feedback, response, and unchanged disagreements.

**Common misconception → self-check:** “Defence means persuasion, and reviewer feedback requires consensus.” Check that the strongest counterargument and evidence that would change the decision are explicit.

**Failure/negative modes:** Solution lock-in; hidden critical risk; unassessable artifacts; copied submission; defence that rewards confidence over evidence.

**Evidence options:** **Business:** proposal narrative, stakeholder/value case, and defence slides or equivalent accessible recording. **Technical:** proposal model/blueprint pack, architecture rationale, and defence demonstration or recorded walkthrough.

**Assessment bank (9; sample 5):** Q1 recall: list required defence elements; Q2 comprehension: distinguish proposal from final dossier; Q3 application: audit proposal completeness; Q4 application: improve a weak option set; Q5 application: select decision-changing evidence; Q6 analysis: evaluate a counterargument response; Q7 failure: recognise persuasion replacing evidence; Q8 artifact critique: find an unassessable or inaccessible artifact; Q9 constructed response: deliver a concise defence excerpt scored with the proposal checklist.

**Sources:** Rumelt for strategic coherence; Klein for challenge and pre-mortem; Checkland and Wardley for inquiry and mapping. **Currency review:** refresh all case-specific market, vendor, standards, and regulatory evidence used in proposals.

### ST-PHD-30 — 30. Independent Capstone: System Strategy and Design Dossier

**Prerequisites:** ST-PHD-29 and Lessons 1–28 complete. **Estimated minutes:** 210.

**Outcomes:** Learners can:
1. Integrate a problem-system model, stakeholder/boundary analysis, and evidence plan into an independent dossier.
2. Compare at least three genuinely different options under uncertainty and support the choice with a Wardley Map and market positioning.
3. Deliver a service/socio-technical blueprint, pre-mortem controls/owners/triggers, metrics, and a conditional evolution roadmap.
4. Defend assumptions, limitations, negative outcomes, and evidence that would change the decision.

**Opening example:** A dossier containing a Wardley Map and dashboard but no defensible boundary, option mechanism, or risk decision is a collection of artifacts—not yet a system strategy.

**Business lens:** The dossier must cohere as a strategy: diagnosis, beneficiary value, alternatives, choice, operating ownership, economics, and conditional investment.

**Technical lens:** It must cohere as a socio-technical design: data/control flows, dependencies, controls, degraded operation, measures, and evolution/exit paths.

**Minimal worked example — why:** Use the chain evidence → problem model → divergent options → evaluation → chosen service/architecture → controls/metrics → evolution triggers. Each artifact answers a different question and cross-references the decision it informs; this makes the reasoning auditable rather than merely visual.

**Progressive exercise:**
1. **Guided:** Run a final completeness and cross-reference audit using the dossier checklist below.
2. **Variation:** Independently red-team one load-bearing assumption, revise the affected artifacts, and record residual disagreement.
3. **Transfer:** Submit the independent dossier, source/evidence log, proposal-defence record, and final response to review actions.

**Common misconception → self-check:** “The capstone is a compilation of earlier slides.” Check that every artifact supports an explicit decision, earlier work has been critically revised, and the submission is the learner’s own independent analysis.

**Failure/negative modes:** Reused or unoriginal submission; unsupported claims; fewer than three genuine options; missing risk ownership; deterministic commoditisation; critical unsafe, unlawful, or privacy-violating recommendations.

**Evidence options:** Use the capstone business/technical artifact table below. Either route must contain the same required reasoning and meet the same rubric.

**Assessment bank (10; sample 5):** Q1 recall: identify required dossier components; Q2 comprehension: state the capstone pass rule; Q3 application: audit artifact completeness; Q4 application: distinguish three genuine options; Q5 application: check Wardley/CLD complementarity; Q6 analysis: critique evaluation under uncertainty; Q7 analysis: critique roadmap alternatives and non-commodity reasoning; Q8 failure: identify missing controls/owners/triggers or unsafe recommendations; Q9 constructed response: defend the strongest counterargument and decision-changing evidence; Q10 constructed response: evaluate evidence-plan quality, limitations, and independent revision.

**Sources:** Draw selectively on Meadows, Checkland, Sterman, Senge, Wardley, Rumelt, Klein, Leveson, and the additional literature listed below. **Currency review:** revalidate every fast-moving claim and source at submission; foundational attribution does not validate current case facts.

## 7. Independent capstone specification

### Required dossier

The learner submits an original, accessible dossier using one selected case. Peer feedback and shared fictional inputs are allowed; submitting another learner’s analysis or reusing an entire prior submission is not. The Context Engineering capstone, if attempted later, requires separate context-system design and evaluation work.

1. **Problem-system model:** events, patterns, candidate structures/mental models, and an appropriate CLD or stock/flow representation.
2. **Stakeholder and boundary analysis:** purpose, power/incentives, perspectives, excluded parties, and boundary rationale.
3. **Evidence plan:** questions, sources, methods, provenance, ethics/permissions, uncertainties, disconfirming evidence, and claim limits.
4. **At least three genuinely different options:** different mechanisms, boundaries, ownership, or commitments; include do-nothing/defer where relevant.
5. **Evaluation under uncertainty:** scenarios, assumptions, sensitivity, downside, reversibility/real options, and decision triggers.
6. **Wardley Map:** user needs, value chain, visibility, Genesis/Custom-Built/Product/Commodity evolution, constraints/inertia/gameplay, multiple perspectives, evidence, and limitations. Include a complementary causal model where dynamics matter.
7. **Market positioning and value:** target beneficiary, category, real alternatives, differentiation, value proposition, and proportionate unit-economics reasoning.
8. **Service/socio-technical blueprint:** user experience, human work, policy, data/control flows, responsibilities, dependencies, failure paths, and degraded operation.
9. **Pre-mortem and negative-outcome plan:** specific failure scenarios, affected parties, preventive/detective/corrective controls, owners, triggers, residual risk, and explicit decision changes.
10. **Metrics and feedback governance:** outcomes, candidate leading indicators, guardrails, sources, owners, cadence, limitations, and trigger-linked actions.
11. **Evolution and portfolio roadmap:** evidence-based stage hypotheses, signposts, build/buy/partner/sunset choices, exit/continuity, and plausible paths where differentiation persists.
12. **Reflection and defence record:** strongest counterargument, reviewer feedback, revisions, unresolved disagreements, and evidence that would change the choice.

### Business and technical artifact options

| Dossier dimension | Business evidence route | Technical evidence route |
|---|---|---|
| Problem and stakeholders | System problem brief, stakeholder/power analysis, baseline trends | Context/dependency model, event/queue/data analysis, CLD linked to telemetry |
| Evidence | Interview/observation plan, document triangulation, value and ethics log | Study protocol, data contracts/provenance, metric validity and reproducibility plan |
| Options and evaluation | Strategy cards, investment scenarios, real-options narrative | Architecture cards, migration/reversibility analysis, sensitivity model |
| Wardley and positioning | User-anchored map, category/positioning canvas, ecosystem narrative | Component/dependency map, evolution evidence, interoperability and lock-in analysis |
| Service and architecture | Service blueprint, operating responsibilities, customer/service commitments | Socio-technical blueprint, data/control flow, NFRs, failure and recovery design |
| Risk and metrics | Pre-mortem register, accountability charter, outcome/guardrail scorecard | Failure-chain analysis, control/test matrix, telemetry and alert/runbook specification |
| Evolution | Conditional investment roadmap and portfolio business case | Modularity/portability roadmap, architecture decision records, exit testing |

Both routes must answer: What problem and for whom? What alternatives were considered? What evidence supports the choice? What could cause harm? How will success and failure be detected? What happens as the offering evolves?

### Six-criterion 0–4 rubric

| Criterion | 0 | 1 | 2 | 3 | 4 |
|---|---|---|---|---|---|
| **1. Problem-system and stakeholder/boundary framing** | Missing or not assessable | Event/solution-led; major stakeholder or boundary omissions | Some systemic structure and perspectives, but important gaps or weak evidence | Clear, evidence-linked problem system; justified boundary and material perspectives | Insightful multi-perspective framing; alternatives, exclusions, and uncertainties are critically examined |
| **2. Evidence and inquiry quality** | Missing or not assessable | Unsupported claims; no viable method or provenance | Partial evidence plan; limited triangulation, ethics, or disconfirmation | Proportionate, traceable methods; sources, limits, and uncertainties are explicit | Robust triangulation and reproducibility; disconfirming evidence and claim boundaries materially shape conclusions |
| **3. Genuine options and evaluation under uncertainty** | Missing or not assessable | Fewer than three options or only superficial variants; no evaluation | Three options but limited differentiation, scenarios, sensitivity, or reversibility | At least three genuine options compared transparently with downside and decision triggers | Options explore fundamentally different mechanisms; evaluation reveals trade-offs and changes the commitment path |
| **4. Wardley, positioning, and evolution reasoning** | Missing or not assessable | Technology-first map; positioning or roadmap absent/unsupported | Map or positioning partially complete; single perspective or deterministic evolution | User-anchored, evidence-based map and position; constraints, perspectives, limits, and conditional paths included | Map complements causal modelling and materially informs positioning/portfolio choices; strong counter-scenarios and evidence gates |
| **5. Service/socio-technical design, metrics, and feasibility** | Missing or not assessable | Artifacts disconnected; human work, ownership, or feasibility largely absent | Partial blueprint and metrics; important ownership, failure-path, or feasibility gaps | Coherent feasible blueprint with responsibilities, degraded operation, outcomes/guardrails, and governance | Elegant cross-layer coherence; invisible work and failure paths are addressed; measures and operations are testable |
| **6. Negative-outcome/risk reasoning and governance** | Missing or not assessable | Generic risks; no usable controls, owners, or triggers | Some specific harms and controls, but residual risk, remedy, or decision changes are incomplete | Specific pre-mortem leads to controls, owners, triggers, residual-risk decisions, and design changes | Anticipatory, participation-aware governance addresses externalities and common-mode failures; stop/remedy conditions are robust |

**Pass rule:** At least **18/24**, **no criterion scored 0**, and **criterion 6 at least 2/4**. Any critical unsafe, unlawful, or privacy-violating recommendation requires revision regardless of total. A high total cannot compensate for an unassessable criterion or inadequate risk reasoning.

### Proposal-defence checklist

**Format:** 10-minute presentation or equivalent accessible recorded defence, followed by questions. Slides are optional; the reasoning and artifacts are required.

- [ ] States the problem, intended beneficiary, boundary, and most important uncertainty.
- [ ] Shows the problem-system model and explains why the boundary is appropriate.
- [ ] Presents at least three genuinely different options and the evaluation criteria.
- [ ] Explains the chosen design and why its business and technical mechanisms cohere.
- [ ] Shows how the Wardley Map informs the choice and where a causal model is still needed.
- [ ] States the strongest counterargument fairly and responds without dismissing it.
- [ ] Describes a plausible negative outcome, affected parties, control, owner, trigger, remedy, and residual risk.
- [ ] Identifies metrics/guardrails and how feedback can change operation.
- [ ] Gives a conditional evolution path, including a future where differentiation persists.
- [ ] Names specific evidence that would change the decision and records resulting revisions.
- [ ] Provides readable slides/artifacts, text alternatives for diagrams, and an accessible defence format.

## 8. Foundational source list

These are starting points for facilitator and author review, not exhaustive or exact citation lists. Verify bibliographic details and editions during implementation rather than inferring them here.

- **Donella Meadows:** systems elements, stocks/flows, feedback, delays, boundaries, and leverage points.
- **Peter Checkland:** soft systems methodology, rich pictures, purposeful activity, boundaries, and plural perspectives.
- **John Sterman:** business dynamics, system dynamics, simulation, delays, and model validation/limits.
- **Peter Senge:** systems archetypes, mental models, organisational learning, and reinforcing behaviour.
- **Simon Wardley and the Wardley mapping community:** user-anchored value chains, visibility, evolution, constraints, inertia, gameplay, and mapping limitations.
- **Richard Rumelt:** strategic diagnosis, guiding policy, coherent action, focus, and trade-offs.
- **Gary Klein:** pre-mortem method and prospective failure reasoning.
- **Nancy Leveson:** system safety, controls, safety cases, and socio-technical accident/failure thinking.
- **Additional starting literature:** established service-blueprinting and socio-technical systems work; decision analysis and real options; qualitative/quantitative/mixed methods; organisation design and operating models; performance measurement; platform economics and standards; responsible innovation and anticipatory governance.

**Source-use rule:** Separate durable concepts from current examples. Vendor material may illustrate a claim but is not independent validation. No source above should be represented as endorsing this curriculum or as guaranteeing current legal, regulatory, standards, or vendor accuracy.

## 9. Implementation review gates

Implementation must not proceed until each applicable gate has recorded evidence, reviewers, issues, and resolution.

| Gate | Required review evidence | Pass condition |
|---|---|---|
| **G1 — Outline and outcome coverage** | Trace matrix for all 30 stable IDs, approved titles, prerequisites, minutes, and 2–4 outcomes | Exactly five levels of six; every requested topic has explicit outcomes and assessment; no Context Engineering dependency |
| **G2 — Lesson-contract completeness** | Author checklist and sampled lesson reviews | Every lesson has opening example, both lenses, why-focused worked example, guided/variation/transfer exercise, misconception/self-check, failure modes, evidence options, bank, and sources |
| **G3 — Assessment validity** | Item trace matrix, answer review, independent numeric checks, sampling/retake tests | Each bank has 8–10 items and required cognitive mix; five-item sampling, shuffling, explanatory feedback, review queue, and level pass marks work; every outcome is assessed |
| **G4 — Case equivalence and learner access** | Northstar/Aster/Meridian variants plus business and technical reviewer attempts | Equivalent outcomes across packs; authorised/sanitised-case route works; neither role needs the other’s prior specialist knowledge to meet the common standard |
| **G5 — Wardley and dynamics integrity** | Expert review of Lesson 14, NP3, and capstone artifacts | User needs, chain, visibility, four evolution labels, constraints/inertia/gameplay, perspectives, and limitations are present; maps complement rather than replace CLD/system dynamics |
| **G6 — Negative-outcome effectiveness** | Pre-mortem, safety-case, governance, and capstone samples | Findings lead to controls, owners, triggers, remedies, residual-risk decisions, and actual design changes; unsafe/unlawful/privacy-violating recommendations block passing |
| **G7 — Evolution and economic reasoning** | Roadmap, portfolio, unit-economics, and standards/platform reviews | Commoditisation is never assumed inevitable; remain-differentiated and exit paths exist; calculations and vendor/market claims are independently checked |
| **G8 — Capstone calibration** | Double-scored sample dossiers and defence recordings across both evidence routes | Six-criterion rubric is applied consistently; 18/24, no-zero, and risk ≥2 rules are enforced; business/technical routes have equivalent rigour; defence checklist is usable |
| **G9 — Source and currency review** | Source register with owner, review date, claim type, and primary-source links | Bibliographic details verified; fast-moving vendor, market, standards, legal, regulatory, accessibility, and tool claims freshly reviewed; unsupported version claims removed |
| **G10 — Artifact accessibility and safety** | Accessibility review, text alternatives, data-handling check, facilitation guide | Diagrams have text equivalents; exercises are accessible; no real sensitive data is required; workshop and pre-mortem activities avoid blame and retaliation |
| **G11 — Implementation readiness** | Deferred-decision record for visual design, authoring format, labs, hosting, progress namespaces, and prerequisite enforcement | Technology choices follow blueprint approval; progress/storage namespaces are unique; prerequisite and pass-only completion logic are tested without documentation drift |
