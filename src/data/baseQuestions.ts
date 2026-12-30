import type { CismQuestion } from '@/types/cism';

/**
 * 40 core hand-authored CISM questions (10 per domain) migrated from the initial design prototype.
 * Phase 2 expands this bank to 500 unique, non-repetitive exam-style questions aligned to the
 * Nov 3, 2026 ISACA CISM Exam Content Outline (18% / 20% / 33% / 29%).
 */
export const BASE_QUESTIONS: CismQuestion[] = [
  // DOMAIN 1 — Information Security Governance (10)
  {
    id: 'd1q1',
    domain: 1,
    topic: 'Steering Committee',
    q: 'What is the PRIMARY purpose of an Information Security Steering Committee?',
    options: [
      'Approve firewall rule changes and endpoint baselines.',
      'Align information security strategy with business objectives and stakeholder accountability.',
      'Lead technical containment during active security incidents.',
      'Conduct annual penetration tests across critical applications.',
    ],
    answer: 1,
    whyRight:
      'A steering committee brings cross-functional leadership together so security investments, risk decisions, and policies stay aligned with business goals.',
    whyWrong: [
      'Operational control configuration belongs to IT/SecOps.',
      'Incident containment is executed by the Incident Response Team.',
      'Penetration testing is an independent assurance activity, not a committee function.',
    ],
    source: 'seed',
  },
  {
    id: 'd1q2',
    domain: 1,
    topic: 'Security Charter',
    q: 'A newly hired Information Security Manager struggles to get business units to adopt mandatory security standards. What should be established FIRST?',
    options: [
      'Deploy automated compliance blocking agents on all endpoints.',
      'Obtain senior management approval for a formal Information Security Program Charter.',
      'Send a memo detailing potential regulatory fines to all employees.',
      'Begin performing surprise audits on non-compliant departments.',
    ],
    answer: 1,
    whyRight:
      'A formal charter signed by senior management grants the authority, mandate, and accountability required to enforce governance across business units.',
    whyWrong: [
      'Technical enforcement without organizational mandate causes business disruption and pushback.',
      'Fear-based memos do not establish formal authority.',
      'Audits require an approved governance mandate and standards first.',
    ],
    source: 'seed',
  },
  {
    id: 'd1q3',
    domain: 1,
    topic: 'KGI vs KPI',
    q: 'Which of the following is the BEST example of a Key Goal Indicator (KGI) for an enterprise security awareness program?',
    options: [
      '95% of employees completed annual security training on schedule.',
      'Zero material regulatory fines attributable to employee negligence this year.',
      'Four simulated phishing campaigns delivered per quarter.',
      'Average time to report a suspicious email dropped from 18 to 6 minutes.',
    ],
    answer: 1,
    whyRight:
      'A KGI measures whether the overarching business/governance goal was achieved ("zero regulatory fines"), whereas KPIs measure process performance along the way.',
    whyWrong: [
      'Training completion % is a KPI measuring activity/process.',
      'Number of phishing simulations is an operational output metric.',
      'Reporting speed is a KPI measuring operational efficiency.',
    ],
    source: 'seed',
  },
  {
    id: 'd1q4',
    domain: 1,
    topic: 'Policy Hierarchy',
    q: 'When drafting an enterprise information security governance framework, which document defines high-level management intent and mandatory rules?',
    options: ['Procedure', 'Guideline', 'Policy', 'Runbook'],
    answer: 2,
    whyRight:
      'Security policies express senior management intent and set mandatory, technology-neutral requirements that remain stable over time.',
    whyWrong: [
      'Procedures provide step-by-step operational instructions.',
      'Guidelines are recommended best practices, not mandatory.',
      'Runbooks guide technical teams through specific repeatable tasks.',
    ],
    source: 'seed',
  },
  {
    id: 'd1q5',
    domain: 1,
    topic: 'Board Reporting',
    q: 'When reporting quarterly security status to the Board of Directors, what should the Information Security Manager emphasize MOST?',
    options: [
      'Total number of malware signatures blocked by the firewall.',
      'How security risk posture and initiatives impact strategic business objectives.',
      'Detailed CVSS scores of every unpatched workstation.',
      'Daily ticket resolution volume of the SOC team.',
    ],
    answer: 1,
    whyRight:
      'Boards govern risk, strategy, and investment—translating security metrics into business impact and risk appetite drives informed decisions.',
    whyWrong: [
      'Blocked signature counts lack risk/business context.',
      'Raw CVSS lists overwhelm executive oversight.',
      'SOC ticket volume is an operational KPI for IT management.',
    ],
    source: 'seed',
  },
  {
    id: 'd1q6',
    domain: 1,
    topic: 'Business Alignment',
    q: 'Which factor is MOST critical when developing an enterprise information security strategy?',
    options: [
      'Deploying the latest AI-driven security platform.',
      'Aligning directly with the organization’s mission, strategy, and risk appetite.',
      'Copying the control catalog of a larger competitor.',
      'Achieving 100% elimination of all cyber risk.',
    ],
    answer: 1,
    whyRight:
      'Effective security strategy enables business goals while keeping risk within leadership-approved appetite.',
    whyWrong: [
      'Technology is an enabler, not a strategy.',
      'Peer templates ignore unique business models and risk profiles.',
      'Zero risk is economically and operationally unattainable.',
    ],
    source: 'seed',
  },
  {
    id: 'd1q7',
    domain: 1,
    topic: 'Security Culture',
    q: 'Which action MOST effectively builds a sustainable information security culture across an organization?',
    options: [
      'Visible executive leadership support combined with role-based awareness.',
      'Harsh disciplinary penalties for anyone clicking a phishing link.',
      'Hiding security policies on an internal portal to avoid confusion.',
      'Relying solely on automated technical controls so staff need no training.',
    ],
    answer: 0,
    whyRight:
      'Tone from the top plus tailored, practical training normalizes security-conscious behavior across all roles.',
    whyWrong: [
      'Punitive cultures discourage incident reporting.',
      'Hidden policies undermine compliance and accountability.',
      'Technical controls cannot stop all social engineering or insider errors.',
    ],
    source: 'seed',
  },
  {
    id: 'd1q8',
    domain: 1,
    topic: 'Regulatory Compliance',
    q: 'An organization operates in three jurisdictions with conflicting data privacy laws. What should the Information Security Manager do FIRST?',
    options: [
      'Apply the least restrictive law globally to lower compliance costs.',
      'Engage legal and compliance teams to map applicable obligations and baseline requirements.',
      'Pause all business operations in the strictest region.',
      'Delegate interpretation of the laws to the local IT administrator.',
    ],
    answer: 1,
    whyRight:
      'Legal/compliance specialists interpret regulatory obligations so security can design a defensible, harmonized control baseline.',
    whyWrong: [
      'Lowest common denominator creates regulatory violations.',
      'Halting operations is an extreme business decision without assessment.',
      'IT administrators lack legal authority to interpret privacy statutes.',
    ],
    source: 'seed',
  },
  {
    id: 'd1q9',
    domain: 1,
    topic: 'Three Lines Model',
    q: 'Under good governance principles, why should the CISO generally avoid reporting exclusively to the IT Operations Manager?',
    options: [
      'IT managers do not understand encryption.',
      'It creates a potential conflict of interest between operational uptime/speed and independent risk oversight.',
      'It prevents the CISO from managing technical firewalls.',
      'Regulatory laws require the CISO to report to Marketing.',
    ],
    answer: 1,
    whyRight:
      'Reporting to IT operations can suppress bad risk news when delivery speed or cost competes with security governance.',
    whyWrong: [
      'Technical literacy is not the core governance issue.',
      'Governance oversight is stronger when separated from operations.',
      'Marketing does not provide independent risk oversight.',
    ],
    source: 'seed',
  },
  {
    id: 'd1q10',
    domain: 1,
    topic: 'Business Case',
    q: 'When requesting budget for a new security initiative, what makes the business case MOST compelling to senior executives?',
    options: [
      'Listing every technical feature on the vendor datasheet.',
      'Demonstrating quantified risk reduction, regulatory alignment, and cost-benefit ROI.',
      'Warning that competitors have already bought the product.',
      'Using urgent industry breach headlines alone.',
    ],
    answer: 1,
    whyRight:
      'Executives allocate finite capital based on measurable business value, risk reduction, and return on security investment.',
    whyWrong: [
      'Feature lists fail to show business impact.',
      'Competitor adoption is not a justified risk need.',
      'Fear/FUD without quantified exposure weakens credibility.',
    ],
    source: 'seed',
  },

  // DOMAIN 2 — Information Risk Management (10)
  {
    id: 'd2q1',
    domain: 2,
    topic: 'Residual Risk Ownership',
    q: 'Who is accountable for formally accepting residual risk when it exceeds the organization’s defined risk appetite?',
    options: [
      'The Information Security Manager.',
      'The Senior Business / Risk Owner.',
      'The External Auditor.',
      'The System Administrator.',
    ],
    answer: 1,
    whyRight:
      'Risk ownership stays with senior management/the business owner who holds authority over the business process and budget—never solely with InfoSec.',
    whyWrong: [
      'InfoSec advises, quantifies, and documents risk, but cannot accept business risk on its own.',
      'Auditors provide independent assurance only.',
      'Sysadmins operate controls and lack business authority.',
    ],
    source: 'seed',
  },
  {
    id: 'd2q2',
    domain: 2,
    topic: 'ALE Calculation',
    q: 'An asset is valued at $200,000, a threat has an Exposure Factor (EF) of 25%, and it occurs once every 2 years (ARO = 0.5). What is the Annualized Loss Expectancy (ALE)?',
    options: ['$50,000', '$25,000', '$100,000', '$10,000'],
    answer: 1,
    whyRight:
      'SLE = Asset Value × EF = $200,000 × 0.25 = $50,000. ALE = SLE × ARO = $50,000 × 0.5 = $25,000 per year.',
    whyWrong: [
      '$50,000 is the SLE (single event loss), not annualized.',
      '$100,000 ignores both the exposure factor and 2-year rate.',
      '$10,000 miscalculates the multiplication.',
    ],
    source: 'seed',
  },
  {
    id: 'd2q3',
    domain: 2,
    topic: 'Risk Appetite vs Tolerance',
    q: 'Which statement BEST distinguishes risk appetite from risk tolerance?',
    options: [
      'Appetite is technical; tolerance is financial.',
      'Appetite is the broad level of risk leadership is willing to take; tolerance is acceptable variance around it.',
      'Tolerance is set by the board; appetite is set by the SOC analyst.',
      'They are identical terms used interchangeably in quantitative analysis.',
    ],
    answer: 1,
    whyRight:
      'Risk appetite sets strategic willingness to accept risk; risk tolerance defines measurable deviation bands for specific metrics or processes.',
    whyWrong: [
      'Both apply across business, financial, and operational dimensions.',
      'Senior leadership sets appetite; operational metrics reflect tolerance.',
      'They represent distinct layers of governance.',
    ],
    source: 'seed',
  },
  {
    id: 'd2q4',
    domain: 2,
    topic: 'Data Classification',
    q: 'Why is data classification typically performed BEFORE selecting technical security controls?',
    options: [
      'It satisfies the requirement to encrypt every file equally.',
      'It aligns protection cost and control strength with business value and sensitivity.',
      'It eliminates the need for risk assessments.',
      'It transfers all legal liability to the data owner.',
    ],
    answer: 1,
    whyRight:
      'Classification prevents overspending on low-value assets while ensuring critical/regulated assets receive appropriate controls.',
    whyWrong: [
      'Equal encryption wastes resources on public data.',
      'Classification informs risk assessments rather than replacing them.',
      'Legal accountability remains with the organization.',
    ],
    source: 'seed',
  },
  {
    id: 'd2q5',
    domain: 2,
    topic: 'Critical Vulnerability Triage',
    q: 'A critical vulnerability is found in a legacy customer-facing app generating 40% of annual revenue. What should the Information Security Manager do FIRST?',
    options: [
      'Immediately take the application offline.',
      'Assess the business impact and risk exposure of both exploitation and downtime.',
      'Wait until the next quarterly maintenance window to patch.',
      'Purchase a Web Application Firewall (WAF) immediately.',
    ],
    answer: 1,
    whyRight:
      'Managers evaluate business impact and risk likelihood before taking actions that disrupt major revenue streams or spend budget.',
    whyWrong: [
      'Immediate shutdown risks severe revenue loss without leadership sign-off.',
      'Waiting ignores urgency without knowing exposure.',
      'Buying a tool before assessing risk may misallocate budget.',
    ],
    source: 'seed',
  },
  {
    id: 'd2q6',
    domain: 2,
    topic: 'Risk Transfer Limits',
    q: 'An organization purchases cyber insurance to address ransomware exposure. What risk remains with the organization?',
    options: [
      'None—all financial and operational risk is eliminated.',
      'Reputational damage, operational disruption, and uninsurable regulatory/contractual liabilities.',
      'Only the cost of antivirus software.',
      'Only physical server hardware theft.',
    ],
    answer: 1,
    whyRight:
      'Risk transfer shifts financial loss under policy terms, not accountability, reputation, downtime, or governance obligations.',
    whyWrong: [
      'Insurance never eliminates operational or reputational impact.',
      'Software costs are operational budgets.',
      'Policies cover more than theft, yet leave governance duties intact.',
    ],
    source: 'seed',
  },
  {
    id: 'd2q7',
    domain: 2,
    topic: 'Cost-Benefit Safeguards',
    q: 'A control costs $60,000/year to operate and reduces an annualized loss expectancy (ALE) from $80,000 to $50,000. What should the manager recommend?',
    options: [
      'Implement it immediately because it cuts risk.',
      'Do not implement this specific control as proposed; seek a more cost-effective alternative.',
      'Ignore the risk permanently.',
      'Double the control budget to eliminate the remaining $50,000.',
    ],
    answer: 1,
    whyRight:
      'Risk reduction value is $30,000 ($80k − $50k), which is less than the $60,000 annual control cost—making it not cost-effective.',
    whyWrong: [
      'Spending $60k to save $30k yields negative ROI.',
      'Ignoring risk leaves $80k exposure unaddressed.',
      'Doubling spend worsens the negative cost-benefit ratio.',
    ],
    source: 'seed',
  },
  {
    id: 'd2q8',
    domain: 2,
    topic: 'Inherent vs Residual Risk',
    q: 'What is "inherent risk"?',
    options: [
      'Risk remaining after all safeguards and controls are applied.',
      'The raw level of risk before any controls or mitigations are applied.',
      'Risk transferred to a third-party cloud vendor.',
      'Risk caused strictly by natural disasters.',
    ],
    answer: 1,
    whyRight:
      'Inherent risk reflects natural exposure without existing controls; residual risk is what remains after controls operate.',
    whyWrong: [
      'That describes residual risk.',
      'Vendor risk still carries inherent and residual components.',
      'Inherent risk covers all threat categories, not only nature.',
    ],
    source: 'seed',
  },
  {
    id: 'd2q9',
    domain: 2,
    topic: 'Risk Register Maintenance',
    q: 'When should the enterprise risk register be updated?',
    options: [
      'Only once every five years during board re-election.',
      'Continuously—when significant business, technology, threat, or regulatory changes occur.',
      'Only after an external auditor flags a finding.',
      'Never after initial sign-off.',
    ],
    answer: 1,
    whyRight:
      'Risk registers are living governance tools that must reflect evolving threats, new projects, incidents, and regulatory shifts.',
    whyWrong: [
      'Five years is far too stale for modern threat landscapes.',
      'Waiting for audit findings is reactive.',
      'Static registers lose decision value immediately.',
    ],
    source: 'seed',
  },
  {
    id: 'd2q10',
    domain: 2,
    topic: 'Shadow IT / SaaS Bypass',
    q: 'A business unit wants to bypass vendor security due diligence to launch a SaaS tool ahead of a deadline. What should the Information Security Manager do FIRST?',
    options: [
      'Grant a permanent exception immediately.',
      'Perform a targeted risk and data-sensitivity assessment and escalate residual risk to the risk owner.',
      'Block the vendor’s domains on the DNS server.',
      'Provision SSO accounts now and inspect contracts next year.',
    ],
    answer: 1,
    whyRight:
      'Scope the actual data sensitivity and risk exposure, then require the accountable risk owner to formally accept or reject any exception.',
    whyWrong: [
      'Permanent bypass removes governance permanently.',
      'DNS blocking without assessment overreacts operationally.',
      'Granting access before review creates immediate unmanaged exposure.',
    ],
    source: 'seed',
  },

  // DOMAIN 3 — Information Security Program (10)
  {
    id: 'd3q1',
    domain: 3,
    topic: 'Third-Party Contracts',
    q: 'A firm outsources customer analytics to a third-party SaaS vendor. Which action is MOST important BEFORE signing the contract?',
    options: [
      'Require a specific brand of endpoint antivirus.',
      'Include right-to-audit clauses, clear security SLAs, and breach notification timelines.',
      'Ask for the vendor’s internal network diagram for the SOC.',
      'Mandate annual pentests performed by the vendor’s internal IT team.',
    ],
    answer: 1,
    whyRight:
      'Enforceable contractual clauses lock in measurable security obligations, incident notification duties, and independent oversight before data leaves.',
    whyWrong: [
      'Dictating a product brand ignores outcome-based assurance.',
      'A topology diagram offers no enforceable legal accountability.',
      'Internal vendor testing lacks independence.',
    ],
    source: 'seed',
  },
  {
    id: 'd3q2',
    domain: 3,
    topic: 'Metrics Selection',
    q: 'Why should information security program metrics be tied directly to business processes?',
    options: [
      'So IT staff can compare firewall CPU utilization.',
      'Because leadership funds and evaluates security against revenue, compliance, and service continuity.',
      'To hide technical failures from auditors.',
      'To replace the need for security policies.',
    ],
    answer: 1,
    whyRight:
      'Business-aligned metrics clarify program value and show whether controls actually protect critical business outcomes.',
    whyWrong: [
      'CPU usage is an infrastructure stat, not a program metric.',
      'Metrics must improve transparency, not hide gaps.',
      'Metrics measure policy effectiveness; they do not replace policy.',
    ],
    source: 'seed',
  },
  {
    id: 'd3q3',
    domain: 3,
    topic: 'SDLC / Secure by Design',
    q: 'When is it MOST cost-effective to integrate security requirements into a new application?',
    options: [
      'During post-deployment incident response.',
      'During requirements gathering and architecture design.',
      'Immediately after the first external penetration test.',
      'One week before retiring the application.',
    ],
    answer: 1,
    whyRight:
      'Addressing security early in requirements and design dramatically lowers rework costs and prevents structural vulnerabilities.',
    whyWrong: [
      'Fixing flaws after launch is exponentially more expensive.',
      'Pentests find issues late in the lifecycle.',
      'Retiring systems is far too late for design security.',
    ],
    source: 'seed',
  },
  {
    id: 'd3q4',
    domain: 3,
    topic: 'RBAC & Least Privilege',
    q: 'An audit finds 35% of employees retain legacy access privileges after transferring departments. Which program control addresses this BEST?',
    options: [
      'Purchasing stronger perimeter firewalls.',
      'Periodic access recertification combined with role-based access control (RBAC).',
      'Disabling employee email accounts on weekends.',
      'Requiring longer user passwords.',
    ],
    answer: 1,
    whyRight:
      'RBAC aligns permissions to job function, and periodic recertification catches privilege creep when staff change roles.',
    whyWrong: [
      'Perimeter firewalls do not govern internal privilege creep.',
      'Blocking weekend email does not remove excess permissions.',
      'Stronger passwords do not restrict excessive authorization.',
    ],
    source: 'seed',
  },
  {
    id: 'd3q5',
    domain: 3,
    topic: 'Program Roadmap',
    q: 'What should guide the sequencing of projects on a multi-year information security program roadmap?',
    options: [
      'Alphabetical order of vendor quotes.',
      'Risk priority, business impact, regulatory deadlines, and available resources.',
      'Implementing the cheapest tool first regardless of risk.',
      'Deploying every control simultaneously in Quarter 1.',
    ],
    answer: 1,
    whyRight:
      'Prioritizing highest-risk exposures, mandatory deadlines, and realistic capacity maximizes protection per dollar.',
    whyWrong: [
      'Arbitrary ordering ignores risk.',
      'Cheap low-impact tools leave critical exposures open.',
      'Simultaneous launches overwhelm staff and cause outages.',
    ],
    source: 'seed',
  },
  {
    id: 'd3q6',
    domain: 3,
    topic: 'SOC 2 Type II vs Type I',
    q: 'Why does a security manager generally prefer a vendor’s SOC 2 Type II report over a Type I report?',
    options: [
      'Type II is cheaper to print.',
      'Type II tests the operating effectiveness of controls over a period of time, not just design at a single point.',
      'Type I only covers physical door locks.',
      'Type II eliminates the need for any contract SLAs.',
    ],
    answer: 1,
    whyRight:
      'Sustained effectiveness over 6–12 months gives stronger assurance than a single-date snapshot of control design.',
    whyWrong: [
      'Printing cost is irrelevant.',
      'Type I still covers relevant Trust Services Criteria at a point in time.',
      'Contracts/SLAs remain essential alongside assurance reports.',
    ],
    source: 'seed',
  },
  {
    id: 'd3q7',
    domain: 3,
    topic: 'Legacy OS Migration',
    q: 'A firm still runs unsupported Windows Server 2008 hosts for a key internal system that cannot be immediately replaced. What is the BEST interim governance action?',
    options: [
      'Accept the risk silently with no documentation.',
      'Implement compensating controls (segmentation, strict access, monitoring), document the exception, and track a funded migration plan.',
      'Uninstall antivirus to save CPU overhead.',
      'Connect the servers directly to the public internet for easier remote patching.',
    ],
    answer: 1,
    whyRight:
      'When immediate remediation is blocked, layer compensating controls, record formal risk acceptance, and set a sunset timeline.',
    whyWrong: [
      'Undocumented risk violates governance.',
      'Removing protections increases exposure.',
      'Direct internet exposure magnifies ransomware risk.',
    ],
    source: 'seed',
  },
  {
    id: 'd3q8',
    domain: 3,
    topic: 'Segregation of Duties',
    q: 'Which control BEST reduces the risk of unauthorized fraud or covert system changes by a single privileged administrator?',
    options: [
      'Segregation of duties and independent logging/review.',
      'Giving every developer domain administrator access for faster fixes.',
      'Sharing one emergency password across the whole IT team.',
      'Removing audit logs to save storage.',
    ],
    answer: 0,
    whyRight:
      'Splitting approval, execution, and audit oversight prevents any single person from committing and hiding unauthorized actions.',
    whyWrong: [
      'Broad admin access increases insider risk.',
      'Shared passwords destroy individual accountability.',
      'Deleting logs destroys detective control and forensics.',
    ],
    source: 'seed',
  },
  {
    id: 'd3q9',
    domain: 3,
    topic: 'Shadow AI Governance',
    q: 'Employees are pasting confidential client notes into unapproved public generative AI tools. What should the Information Security Manager establish FIRST?',
    options: [
      'Confiscate all employee laptops.',
      'Establish an acceptable-use AI policy, data-classification rules, and approved secure alternatives.',
      'Ignore the issue since productivity is higher.',
      'Terminate every employee who used AI tools.',
    ],
    answer: 1,
    whyRight:
      'Clear policy, data boundaries, and safe enterprise alternatives manage leakage risk while supporting legitimate business productivity.',
    whyWrong: [
      'Seizing laptops halts operations unnecessarily.',
      'Ignoring leaks exposes client confidentiality.',
      'Mass termination ignores lack of prior guidance/policy.',
    ],
    source: 'seed',
  },
  {
    id: 'd3q10',
    domain: 3,
    topic: 'Change Management',
    q: 'What is the PRIMARY purpose of a formal IT change management process in a security program?',
    options: [
      'Slow down software releases as much as possible.',
      'Ensure changes are risk-assessed, tested, approved, and reversible before hitting production.',
      'Replace the need for vulnerability scanning.',
      'Give developers direct production write access.',
    ],
    answer: 1,
    whyRight:
      'Controlled changes reduce accidental outages, misconfigurations, and unauthorized security regressions.',
    whyWrong: [
      'Governance optimizes safety and reliability, not arbitrary delay.',
      'Vulnerability scans detect newly discovered flaws independently.',
      'Direct prod access bypasses segregation of duties.',
    ],
    source: 'seed',
  },

  // DOMAIN 4 — Incident Management (10)
  {
    id: 'd4q1',
    domain: 4,
    topic: 'RPO vs RTO',
    q: 'What is the core difference between Recovery Point Objective (RPO) and Recovery Time Objective (RTO)?',
    options: [
      'RPO measures acceptable downtime; RTO measures acceptable data loss.',
      'RPO measures maximum acceptable data loss in time; RTO measures maximum acceptable downtime.',
      'RPO applies only to HR; RTO applies only to Finance.',
      'Both measure the annual cost of backup tapes.',
    ],
    answer: 1,
    whyRight:
      'RPO drives backup/replication frequency (how far back data can be lost); RTO drives failover/recovery speed (how fast service must return).',
    whyWrong: [
      'First option swaps the definitions.',
      'Both apply to critical IT and business processes.',
      'They are time objectives, not tape prices.',
    ],
    source: 'seed',
  },
  {
    id: 'd4q2',
    domain: 4,
    topic: 'Active Ransomware First Step',
    q: 'During an active ransomware attack, a compromised file server is actively encrypting shared drives. What should the manager ensure happens FIRST?',
    options: [
      'Immediately reimage the server.',
      'Isolate the affected server from the network to contain the spread.',
      'Notify all external customers of a breach immediately.',
      'Update the enterprise risk register.',
    ],
    answer: 1,
    whyRight:
      'During active spread, containment takes priority to stop further damage while preserving forensic evidence.',
    whyWrong: [
      'Reimaging destroys volatile evidence and may miss persistence.',
      'External notification is premature before confirming scope/legal duties.',
      'Risk register updates happen after the incident is stabilized.',
    ],
    source: 'seed',
  },
  {
    id: 'd4q3',
    domain: 4,
    topic: 'Tabletop Exercises',
    q: 'Why is a tabletop exercise recommended when first testing a new Incident Response Plan (IRP)?',
    options: [
      'It replaces the need for backups.',
      'It validates roles, escalation paths, and decision-making without disrupting live operations.',
      'It guarantees zero future security incidents.',
      'It automatically patches vulnerable servers.',
    ],
    answer: 1,
    whyRight:
      'Low-cost, non-disruptive walkthroughs expose gaps in communication and ownership before attempting higher-risk live simulations.',
    whyWrong: [
      'Exercises never replace technical backups.',
      'No test guarantees zero incidents.',
      'Tabletops test processes, not automated patching.',
    ],
    source: 'seed',
  },
  {
    id: 'd4q4',
    domain: 4,
    topic: 'Forensic Preservation',
    q: 'To keep digital evidence admissible in potential legal proceedings, which factor is MOST critical?',
    options: [
      'Deleting duplicate log files to keep disks tidy.',
      'Maintaining a documented chain of custody and cryptographic hashes of forensic images.',
      'Emailing raw disk images unencrypted to external counsel.',
      'Rebooting the compromised server several times before imaging.',
    ],
    answer: 1,
    whyRight:
      'Chain of custody plus cryptographic hashing proves evidence integrity and who handled it at every stage.',
    whyWrong: [
      'Deleting logs compromises completeness.',
      'Unencrypted email risks tampering/leakage.',
      'Rebooting wipes volatile RAM evidence.',
    ],
    source: 'seed',
  },
  {
    id: 'd4q5',
    domain: 4,
    topic: 'Business Impact Analysis',
    q: 'Which deliverable is the PRIMARY output of a Business Impact Analysis (BIA)?',
    options: [
      'List of employee badge numbers.',
      'Identification of critical business processes, recovery priorities, RTOs, RPOs, and maximum tolerable downtime.',
      'A new firewall rulebase.',
      'Annual marketing budget forecast.',
    ],
    answer: 1,
    whyRight:
      'A BIA links business functions to downtime impact so continuity and disaster recovery plans invest in the right priorities.',
    whyWrong: [
      'Badge lists are physical access inventory.',
      'Firewall rules are technical controls.',
      'Marketing budgets do not set recovery priorities.',
    ],
    source: 'seed',
  },
  {
    id: 'd4q6',
    domain: 4,
    topic: 'External Communication',
    q: 'Who should approve public statements or regulatory breach notifications during a major cybersecurity incident?',
    options: [
      'The junior SOC analyst who detected the alert.',
      'Senior management in coordination with Legal, PR/Communications, and Privacy/Compliance.',
      'The external firewall vendor.',
      'Any department manager using social media.',
    ],
    answer: 1,
    whyRight:
      'Controlled, accurate, legally vetted messaging prevents misinformation, regulatory penalties, and unnecessary reputational harm.',
    whyWrong: [
      'Analysts lack legal and executive spokesperson authority.',
      'Vendors do not speak for your organization.',
      'Ad-hoc social media posts escalate crisis risk.',
    ],
    source: 'seed',
  },
  {
    id: 'd4q7',
    domain: 4,
    topic: 'Post-Incident Review',
    q: 'What is the PRIMARY goal of a post-incident "lessons learned" review?',
    options: [
      'Assign blame and terminate the responsible engineer.',
      'Identify root causes and control/process gaps to strengthen detection, response, and prevention.',
      'Close the ticket as fast as possible without documentation.',
      'Hide the incident summary from internal audit.',
    ],
    answer: 1,
    whyRight:
      'Blameless post-incident reviews turn crises into measurable improvements across playbooks, controls, and training.',
    whyWrong: [
      'Blame cultures suppress future incident reporting.',
      'Skipping documentation loses institutional learning.',
      'Audit visibility strengthens governance.',
    ],
    source: 'seed',
  },
  {
    id: 'd4q8',
    domain: 4,
    topic: 'Immutable Backups',
    q: 'Why should ransomware recovery strategies include offline or immutable backups?',
    options: [
      'To make daily backups slower.',
      'So attackers with compromised domain credentials cannot encrypt or delete the recovery copies.',
      'To replace encryption for data in transit.',
      'To avoid testing restore procedures.',
    ],
    answer: 1,
    whyRight:
      'Attackers routinely target network-connected backups first to force ransom payments; immutability/air-gapping preserves clean recovery.',
    whyWrong: [
      'Speed is not the primary objective.',
      'Backups do not replace TLS/transit encryption.',
      'Backups must still be regularly restore-tested.',
    ],
    source: 'seed',
  },
  {
    id: 'd4q9',
    domain: 4,
    topic: 'Incident Triage',
    q: 'An organization receives 500 low-level port scans and 1 confirmed exfiltration alert at the same time. How should the incident response plan guide prioritization?',
    options: [
      'Handle alerts strictly in the order received (FIFO).',
      'Prioritize by actual business impact, asset criticality, and severity.',
      'Resolve all 500 port scans first because there are more of them.',
      'Wait until next Monday’s staff meeting.',
    ],
    answer: 1,
    whyRight:
      'Impact-based triage focuses scarce response capacity on active, high-impact threats to critical assets.',
    whyWrong: [
      'FIFO wastes critical minutes on noise.',
      'Volume does not equal business risk.',
      'Delaying active exfiltration maximizes breach damage.',
    ],
    source: 'seed',
  },
  {
    id: 'd4q10',
    domain: 4,
    topic: 'Clean-Room Recovery',
    q: 'Before reconnecting a recovered trading or production server to the main corporate network after a ransomware attack, what is the BEST safeguard?',
    options: [
      'Reconnect immediately and monitor next month.',
      'Validate the host in an isolated staging/clean-room environment, verify patching, and reset privileged credentials.',
      'Email all clients saying the issue never happened.',
      'Disable logging to improve reconnection speed.',
    ],
    answer: 1,
    whyRight:
      'Clean-room validation plus credential resets ensure malware persistence or stolen accounts do not trigger immediate re-infection.',
    whyWrong: [
      'Immediate reconnection risks re-infecting the network.',
      'Dishonesty violates regulatory trust and transparency.',
      'Disabling logging blinds detection during recovery.',
    ],
    source: 'seed',
  },
];
