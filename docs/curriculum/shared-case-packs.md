# Shared Case Packs

## How to use the packs

Each learner selects **one** pack at the start of Systems Thinking & Design. The same pack can be reused in Context Engineering, but the two capstones are submitted and assessed independently.

The packs are deliberately fictional. Do not paste real personal, confidential, or regulated data into exercises. Learners using their own organisation must obtain permission and sanitise the case.

Each pack supplies the same categories of information:

- organisational purpose and stakeholders;
- observable events and longer-term patterns;
- operational and technical constraints;
- candidate strategies and architectures;
- market and ecosystem forces;
- context sources for an AI assistant;
- plausible negative outcomes;
- evidence for the four-stage evolution exercise.

## Common evolution stages

| Stage | Offering state | Typical questions | Evidence to collect |
|---|---|---|---|
| 1. Novel service | Uncertain need, manual workarounds, high variability | Is the problem real? Who experiences it? What is the smallest useful service? | Interviews, baseline measures, service observations |
| 2. Custom differentiation | Tailored solution, specialist knowledge, higher delivery cost | Which capabilities create value? What should remain bespoke? | Outcome data, cost-to-serve, customer feedback |
| 3. Productisation | Repeated demand, reusable components, emerging alternatives | What can be standardised without losing value? | Adoption, repeatability, support demand, alternatives |
| 4. Commodity pressure | Common features, price competition, interchangeable components | Where does differentiation move? Build, buy, partner, or exit? | Price/cost trends, standards, switching costs, margin |

Stage labels are hypotheses, not a law that every offering must follow. Learners must consider niche persistence, regulation, trust, integration, and service quality as reasons differentiation may endure.

---

## Pack A: Northstar Logistics

### Organisation

Northstar is a fictional regional logistics provider coordinating its own vehicles with independent carriers. Customers include retailers and manufacturers. Northstar promises reliable delivery while protecting margin and driver safety.

### Initial symptoms

- Late deliveries rise after a successful sales campaign.
- Some depots hold excess stock while others expire products.
- Customers repeatedly ask where their shipments are.
- Operations staff copy information between email, spreadsheets, and a transport system.
- A new real-time tracking feature initially delights customers but increases support expectations.

### Stakeholders

Customers, operations controllers, drivers, depot managers, independent carriers, sales teams, safety officers, finance, IT, and regulators.

### System structures to investigate

- Demand forecasting, ordering, inventory, and the bullwhip effect.
- Delivery delays, reactive expediting, cost pressure, and driver behaviour.
- Success increasing demand faster than capacity.
- Fixes that shift problems between depots or onto carriers.
- Delays between operational signals and management action.

### Candidate options

1. Add more depot staff and vehicles.
2. Change customer promises and demand-shaping prices.
3. Redesign planning and carrier collaboration.
4. Introduce an AI operations copilot that recommends exception actions.
5. Partner with a logistics platform rather than building everything internally.

### Context sources for the AI copilot

Shipment records, order promises, inventory snapshots, telematics, carrier messages, contracts, route constraints, standard operating procedures, and historical resolutions.

### Plausible negative outcomes

- Unsafe or illegal routes recommended under cost pressure.
- Confidential contract or customer data exposed across tenants.
- Stale inventory data drives expensive expediting.
- Automation amplifies a feedback loop instead of damping it.
- Carrier selection systematically disadvantages smaller partners.

### Capstone prompts

- **Systems:** choose a delivery-reliability strategy, position it, and roadmap its evolution.
- **Context:** design and evaluate a copilot that recommends exception actions while keeping a human accountable for safety-sensitive decisions.

---

## Pack B: Aster Health

### Organisation

Aster is a fictional care-coordination network connecting clinics, community services, and patients. It wants to reduce missed follow-ups without overwhelming clinicians or weakening patient trust.

All records are synthetic. The scenario is for learning service and information design, not clinical decision-making.

### Initial symptoms

- Referral information arrives in several formats.
- Patients miss follow-ups after being passed between teams.
- Clinics appear busy while urgent needs wait.
- Staff spend time searching for the latest care plan.
- A pilot summary tool saves time in one clinic but creates extra verification work in another.

### Stakeholders

Patients, carers, clinicians, coordinators, clinic managers, community partners, privacy officers, clinical safety officers, IT, and regulators.

### System structures to investigate

- Demand, capacity, referral queues, and delayed feedback.
- Local optimisation that increases whole-network waiting.
- Documentation burden reducing time for care.
- Alert fatigue and automation overtrust.
- Differences in access, digital confidence, language, and health needs.

### Candidate options

1. Add coordinator headcount.
2. Change referral and scheduling rules.
3. Create shared care pathways across organisations.
4. Introduce a human-approved assistant that finds care gaps and drafts next actions.
5. Adopt an external care-coordination platform.

### Context sources for the AI assistant

Synthetic care plans, referral letters, appointment capacity, patient-provided updates, service directories, organisational policies, and approved clinical guidance.

### Plausible negative outcomes

- An urgent need is missed because context is incomplete.
- Sensitive information is revealed to an unauthorised person.
- The system prioritises one group inequitably.
- Staff accept plausible but incorrect drafts without verification.
- Automation increases rather than reduces documentation work.

### Capstone prompts

- **Systems:** design a whole-network follow-up service and its adoption roadmap.
- **Context:** design and evaluate a human-approved assistant with explicit provenance, permission, uncertainty, and escalation behavior.

---

## Pack C: Meridian Financial

### Organisation

Meridian is a fictional commercial financial-services firm handling onboarding and service requests for business customers. It wants faster resolution while preserving fairness, security, and regulatory obligations.

All customers, documents, and transactions are fictional. The scenario does not train learners to make automated credit, insurance, or other regulated decisions.

### Initial symptoms

- Requests wait while staff search across documents and inboxes.
- Teams apply the same policy differently.
- A new self-service portal increases structured data but creates new exception queues.
- Manual reviews grow faster than request volume.
- Customers receive inconsistent explanations for delays.

### Stakeholders

Business customers, service agents, operations managers, compliance officers, fraud teams, risk officers, IT, partners, and regulators.

### System structures to investigate

- Request inflow, review capacity, rework, and queue delays.
- Controls that create workarounds and shadow processes.
- Growth increasing complexity faster than operating capability.
- Local team metrics conflicting with customer and risk outcomes.
- Third-party dependencies and concentrated operational risk.

### Candidate options

1. Add review staff.
2. Simplify requests and policy rules.
3. Redesign the operating model and partner responsibilities.
4. Introduce a human-approved copilot that assembles evidence and drafts responses.
5. Buy a case-management platform and configure internal differentiation around it.

### Context sources for the AI copilot

Synthetic request records, policy versions, customer-provided documents, product terms, interaction history, approval matrices, and approved response templates.

### Plausible negative outcomes

- Outdated policy context produces a non-compliant response.
- One customer’s information appears in another customer’s context.
- A plausible draft conceals missing evidence.
- Fraudsters manipulate documents or instructions to influence the system.
- Speed metrics encourage unsafe automation and unfair treatment.

### Capstone prompts

- **Systems:** choose a service-resolution strategy, position it, and plan its evolution.
- **Context:** design and evaluate a copilot that assembles authorised evidence and drafts responses without making final regulated decisions.

---

## Cross-pack exercise matrix

| Exercise | Logistics | Health | Financial |
|---|---|---|---|
| Feedback loop | Demand → capacity → expediting → cost | Referral → queue → delay → rework | Inflow → review → rework → delay |
| Boundary choice | One depot vs. whole network | One clinic vs. care network | One team vs. end-to-end service |
| Market position | Reliability, flexibility, or cost | Access, continuity, or coordinator efficiency | Speed, consistency, or risk control |
| Pre-mortem focus | Safety and amplification | Missed need and inequity | Compliance and data leakage |
| Context challenge | Fresh operational state | Sensitive, incomplete human context | Authoritative policy and evidence |
| Commodity question | Tracking becomes standard | Summaries become standard | Document assembly becomes standard |

## Learner case canvas

Every learner completes this canvas before Level 201:

1. Purpose and intended beneficiaries.
2. Events, patterns, and possible structures.
3. Boundary and excluded perspectives.
4. Stakeholders, incentives, and power differences.
5. Available evidence and important unknowns.
6. Business constraints and technical constraints.
7. Candidate options, including “do something different” and “do nothing for now.”
8. Potential negative outcomes and affected parties.
9. Context sources, owners, freshness, permissions, and provenance.
10. Evidence that would cause the learner to change the design.
