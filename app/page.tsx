"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import styles from "./page.module.css";

type Sentiment = "positive" | "neutral" | "negative";
type Speaker = "Agent" | "Lead" | "System";

type CallStep = {
  id: string;
  speaker: Exclude<Speaker, "System">;
  text: string;
  delay: number;
  sentiment?: Sentiment;
  objective?: string;
};

type ContactStatus = "queued" | "calling" | "completed" | "skipped";

type Contact = {
  id: string;
  name: string;
  company: string;
  role: string;
  phone: string;
  timezone: string;
  priority: "hot" | "warm" | "nurture";
  status: ContactStatus;
  persona: string;
  painPoints: string[];
  lastInteraction: string;
  tasks: string[];
};

type CallPlaybook = {
  id: string;
  name: string;
  audience: string;
  description: string;
  successCallToAction: string;
  fallbackPlan: string;
  discoveryQuestions: string[];
  keySignals: string[];
  steps: CallStep[];
};

type ConversationMessage = {
  id: string;
  speaker: Speaker;
  text: string;
  sentiment?: Sentiment;
  timestamp: number;
};

type ActiveCall = {
  id: string;
  contact: Contact;
  playbook: CallPlaybook;
  status: "connecting" | "in-progress" | "completed" | "failed";
  startedAt: number;
  stepIndex: number;
  conversation: ConversationMessage[];
  notes: string;
  outcome?: string;
  completedAt?: number;
};

type CallOutcome = {
  id: string;
  contactName: string;
  company: string;
  outcome: string;
  sentimentScore: number;
  notes: string;
  followUp: string;
  timestamp: number;
  status: "success" | "follow-up" | "no-connect";
};

const CONTACT_SEED: Contact[] = [
  {
    id: "contact-amelia",
    name: "Amelia Carter",
    company: "Northwind Logistics",
    role: "VP Operations",
    phone: "+1 (980) 555-1388",
    timezone: "EST (UTC-5)",
    priority: "hot",
    status: "queued",
    persona: "Process-driven operator looking to scale fleet orchestration",
    painPoints: [
      "Manual dispatching burns team hours daily",
      "Visibility gaps after shipments leave warehouses",
      "Legacy system can't centralize partner communication"
    ],
    lastInteraction: "Responded to cold email, asked for capabilities overview",
    tasks: [
      "Qualify automation readiness",
      "Surface logistics ROI benchmarks",
      "Secure discovery workshop for next week"
    ]
  },
  {
    id: "contact-linh",
    name: "Linh Tran",
    company: "Helios Solar",
    role: "Head of Customer Success",
    phone: "+1 (415) 555-2922",
    timezone: "PST (UTC-8)",
    priority: "warm",
    status: "queued",
    persona: "Customer success leader scaling onboarding",
    painPoints: [
      "Onboarding calls stretch to 90 minutes",
      "Different reps capture inconsistent data",
      "Needs predictable playbooks for new product tier"
    ],
    lastInteraction: "Attended webinar, downloaded enterprise onboarding guide",
    tasks: [
      "Diagnose current onboarding workflow",
      "Position outcome-based playbooks",
      "Tentatively schedule pilot rollout session"
    ]
  },
  {
    id: "contact-mateo",
    name: "Mateo Rivera",
    company: "Brightlane Retail",
    role: "Director of Store Experience",
    phone: "+1 (646) 555-7804",
    timezone: "CST (UTC-6)",
    priority: "nurture",
    status: "queued",
    persona: "Omnichannel retail leader piloting AI assisted CX",
    painPoints: [
      "Store associates overwhelmed by cross-channel inquiries",
      "No unified view of shopper journey",
      "Desire to test AI co-pilot without disrupting floor operations"
    ],
    lastInteraction: "Shared pilot KPIs with partnerships manager",
    tasks: [
      "Confirm pilot KPIs and success metrics",
      "Clarify integration timeline expectations",
      "Secure multi-store pilot commitment"
    ]
  }
];

const PLAYBOOKS: CallPlaybook[] = [
  {
    id: "ops-automation",
    name: "Operations Automation Discovery",
    audience: "Process-focused operators exploring orchestration",
    description:
      "Guide prospects through problem framing, ROI quantification, and concrete next steps for deploying the automation co-pilot.",
    successCallToAction: "Book a 45-minute discovery workshop with Ops and RevOps stakeholders.",
    fallbackPlan:
      "Send a tailored follow-up deck with relevant case studies and propose async discovery via collaborative brief.",
    discoveryQuestions: [
      "How are you coordinating real-time decisions across teams today?",
      "Where do hand-offs tend to stall or require manual intervention?",
      "What would a high-impact first automation win look like?"
    ],
    keySignals: [
      "Mention of manual swivel-chair work or spreadsheet reliance",
      "Clear urgency tied to upcoming quarter or initiative",
      "Executive sponsor open to experimentation budget"
    ],
    steps: [
      {
        id: "intro",
        speaker: "Agent",
        text: "Hi {name}, this is Nova calling from Lumen Systems. I saw your note about streamlining orchestration at {company} and wanted to explore how teams like {company} cut manual work by 35%.",
        delay: 1400,
        sentiment: "neutral",
        objective: "Set collaborative tone and show relevance."
      },
      {
        id: "lead-greeting",
        speaker: "Lead",
        text: "Hey there. Yes, I've got a few minutes. We're definitely trying to tighten up how everything flows after a shipment is created.",
        delay: 1800,
        sentiment: "neutral"
      },
      {
        id: "problem-probe",
        speaker: "Agent",
        text: "Perfect. When a shipment goes live today, where do hand-offs get messy or cause rework for your team?",
        delay: 1600,
        sentiment: "neutral",
        objective: "Diagnose workflow friction and quantify."
      },
      {
        id: "problem-detail",
        speaker: "Lead",
        text: "Dispatch spends too much time calling partners and updating internal threads. By the time finance checks margin impact, everything is 12 hours old.",
        delay: 2200,
        sentiment: "negative"
      },
      {
        id: "value-bridge",
        speaker: "Agent",
        text: "That's the exact gap we close. Teams plug our agent into their existing tools and it keeps stakeholders aligned automatically. In similar rollouts ops teams reclaimed ~28 hours each week.",
        delay: 1800,
        sentiment: "positive",
        objective: "Connect pain to proven win backed by signal."
      },
      {
        id: "alignment-check",
        speaker: "Agent",
        text: "If we co-designed a first sprint that automated dispatch escalations and surfaced live margin alerts, would that meaningfully move the needle for your Q3 targets?",
        delay: 2000,
        sentiment: "neutral",
        objective: "Secure agreement on change impact."
      },
      {
        id: "lead-positive",
        speaker: "Lead",
        text: "Definitely sounds in line with what we're chasing. We'd need to involve RevOps and finance to make sure the data flows properly.",
        delay: 2000,
        sentiment: "positive"
      },
      {
        id: "close",
        speaker: "Agent",
        text: "Great. Let's lock a 45-minute workshop early next week with you, RevOps, and finance. I'll bring a blueprint highlighting integrations and projected lift. Does Tuesday or Wednesday morning work better?",
        delay: 1800,
        sentiment: "positive",
        objective: "Book collaborative discovery session."
      },
      {
        id: "commit",
        speaker: "Lead",
        text: "Put us down for Tuesday at 10am ET. Send over anything we should prep.",
        delay: 1800,
        sentiment: "positive"
      },
      {
        id: "wrap",
        speaker: "Agent",
        text: "Perfect, I'll send a brief agenda and the integration checklist in the next hour. Excited to partner on this, {name}.",
        delay: 1500,
        sentiment: "positive",
        objective: "Reiterate value and confirm next steps."
      }
    ]
  },
  {
    id: "onboarding-playbook",
    name: "Scaled Onboarding Consult",
    audience: "Customer success leaders tightening onboarding experiences",
    description:
      "Diagnose onboarding friction, highlight automation patterns, and secure pilot commitment for guided onboarding flows.",
    successCallToAction:
      "Secure agreement to run a playbook design sprint with CS ops and onboarding leads.",
    fallbackPlan:
      "Capture key blockers, send template library, and schedule async working session.",
    discoveryQuestions: [
      "Where do onboarding calls typically extend or go off track?",
      "How do you capture implementation data across teams today?",
      "What would a win look like 30 days into a new rollout?"
    ],
    keySignals: [
      "Mentions of inconsistent kickoffs",
      "Desire for data-driven onboarding insights",
      "Need to scale without hiring"
    ],
    steps: [
      {
        id: "intro",
        speaker: "Agent",
        text: "Hi {name}, Nova here with Lumen Systems. I loved your webinar question about consistent onboarding—mind if we dig into how teams like {company} streamline those 90-minute calls?",
        delay: 1400,
        sentiment: "neutral",
        objective: "Open with context tied to their engagement."
      },
      {
        id: "lead-greeting",
        speaker: "Lead",
        text: "Sure. Always open to ideas if it keeps our team above water.",
        delay: 1800,
        sentiment: "neutral"
      },
      {
        id: "problem-probe",
        speaker: "Agent",
        text: "When you look at this quarter's onboardings, where do customers slow down or require the most manual nudging from your team?",
        delay: 1600,
        sentiment: "neutral",
        objective: "Diagnose friction points and urgency."
      },
      {
        id: "problem-detail",
        speaker: "Lead",
        text: "Calls drift because we dig for the same context every time. Notes live in docs, so there's no single view for downstream teams.",
        delay: 2200,
        sentiment: "negative"
      },
      {
        id: "value-bridge",
        speaker: "Agent",
        text: "Makes sense. Our co-pilot guides reps through adaptive scripts, captures structured data, and syncs playbooks automatically—teams shorten calls to 45 minutes while improving CSAT.",
        delay: 1800,
        sentiment: "positive",
        objective: "Bridge pain to differentiated benefit."
      },
      {
        id: "alignment-check",
        speaker: "Agent",
        text: "If we co-designed a guided onboarding flow that pipes context straight to CS Ops, would that move the metrics you flagged in the webinar?",
        delay: 2000,
        sentiment: "neutral",
        objective: "Gain commitment to explore."
      },
      {
        id: "lead-positive",
        speaker: "Lead",
        text: "It definitely would. We'd need product and CS ops to weigh in before jumping.",
        delay: 2000,
        sentiment: "positive"
      },
      {
        id: "close",
        speaker: "Agent",
        text: "Let's convene a 40-minute design session. I'll bring templates, ROI benchmarks, and a rollout map. Does Thursday afternoon sync with your calendar?",
        delay: 1800,
        sentiment: "positive",
        objective: "Commit to concrete next step."
      },
      {
        id: "commit",
        speaker: "Lead",
        text: "Thursday after 2pm PT works. Send the invite and pre-read.",
        delay: 1800,
        sentiment: "positive"
      },
      {
        id: "wrap",
        speaker: "Agent",
        text: "Amazing, I'll shoot over the prep doc and highlight where to loop in product. Appreciate you taking the time, {name}.",
        delay: 1500,
        sentiment: "positive",
        objective: "Re-cap and reinforce partnership."
      }
    ]
  }
];

function hydrateTemplate(text: string, contact: Contact) {
  return text
    .replaceAll("{name}", contact.name)
    .replaceAll("{company}", contact.company);
}

function formatTime(timestamp: number) {
  return new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(timestamp));
}

function sentimentToLabel(sentiment?: Sentiment) {
  switch (sentiment) {
    case "positive":
      return { label: "Positive", style: styles.sentimentPositive };
    case "negative":
      return { label: "Concern", style: styles.sentimentNegative };
    default:
      return { label: "Neutral", style: styles.sentimentNeutral };
  }
}

function computeSentimentScore(messages: ConversationMessage[]) {
  return messages.reduce((score, message) => {
    if (message.sentiment === "positive") return score + 1;
    if (message.sentiment === "negative") return score - 1;
    return score;
  }, 0);
}

export default function Page() {
  const [contacts, setContacts] = useState<Contact[]>(CONTACT_SEED);
  const [selectedPlaybookId, setSelectedPlaybookId] = useState<string>(PLAYBOOKS[0].id);
  const [activeCall, setActiveCall] = useState<ActiveCall | null>(null);
  const [callHistory, setCallHistory] = useState<CallOutcome[]>([]);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(true);

  const playbackTimer = useRef<NodeJS.Timeout | null>(null);
  const connectTimer = useRef<NodeJS.Timeout | null>(null);
  const voiceRef = useRef<boolean>(voiceEnabled);
  const speechRef = useRef<SpeechSynthesisUtterance | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  const selectedPlaybook = useMemo(
    () => PLAYBOOKS.find((playbook) => playbook.id === selectedPlaybookId) ?? PLAYBOOKS[0],
    [selectedPlaybookId]
  );
  const playbookForDisplay = activeCall?.playbook ?? selectedPlaybook;

  useEffect(() => {
    voiceRef.current = voiceEnabled;
    if (!voiceEnabled && typeof window !== "undefined") {
      window.speechSynthesis.cancel();
    }
  }, [voiceEnabled]);

  useEffect(() => {
    return () => {
      if (playbackTimer.current) clearTimeout(playbackTimer.current);
      if (connectTimer.current) clearTimeout(connectTimer.current);
      if (typeof window !== "undefined") {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeCall?.conversation.length]);

  useEffect(() => {
    if (!activeCall) return;
    if (activeCall.status !== "in-progress") return;

    const nextStep = activeCall.playbook.steps[activeCall.stepIndex];
    if (!nextStep) {
      setActiveCall((prev) =>
        prev
          ? {
              ...prev,
              status: "completed",
              completedAt: Date.now(),
              outcome: prev.outcome ?? prev.playbook.successCallToAction
            }
          : prev
      );
      return;
    }

    if (playbackTimer.current) {
      clearTimeout(playbackTimer.current);
    }

    playbackTimer.current = setTimeout(() => {
      const hydratedText = hydrateTemplate(nextStep.text, activeCall.contact);

      if (voiceRef.current && typeof window !== "undefined" && nextStep.speaker === "Agent") {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(hydratedText);
        utterance.pitch = 1;
        utterance.rate = 1.02;
        speechRef.current = utterance;
        window.speechSynthesis.speak(utterance);
      }

      setActiveCall((previous) => {
        if (!previous || previous.status !== "in-progress") return previous;
        const currentStep = previous.playbook.steps[previous.stepIndex];
        if (!currentStep) {
          return {
            ...previous,
            status: "completed",
            completedAt: Date.now(),
            outcome: previous.outcome ?? previous.playbook.successCallToAction
          };
        }

        const message: ConversationMessage = {
          id: `${previous.id}-${currentStep.id}`,
          speaker: currentStep.speaker,
          text: hydrateTemplate(currentStep.text, previous.contact),
          sentiment: currentStep.sentiment,
          timestamp: Date.now()
        };

        return {
          ...previous,
          conversation: [...previous.conversation, message],
          stepIndex: previous.stepIndex + 1
        };
      });
    }, Math.max(700, nextStep.delay));
  }, [activeCall]);

  useEffect(() => {
    if (!activeCall || activeCall.status !== "completed") return;
    setContacts((prev) =>
      prev.map((contact) =>
        contact.id === activeCall.contact.id && contact.status !== "completed"
          ? { ...contact, status: "completed" }
          : contact
      )
    );

    setCallHistory((prev) => {
      if (prev.find((outcome) => outcome.id === activeCall.id)) {
        return prev;
      }
      const sentimentScore = computeSentimentScore(activeCall.conversation);
      const followUp = sentimentScore >= 1 ? activeCall.playbook.successCallToAction : activeCall.playbook.fallbackPlan;
      const notes =
        activeCall.notes.trim().length > 0
          ? activeCall.notes
          : "Agent did not capture manual notes. Auto-suggested follow-up sent to workspace.";
      const status: CallOutcome["status"] =
        sentimentScore > 0 ? "success" : sentimentScore === 0 ? "follow-up" : "no-connect";

      return [
        {
          id: activeCall.id,
          contactName: activeCall.contact.name,
          company: activeCall.contact.company,
          outcome: activeCall.outcome ?? followUp,
          sentimentScore,
          notes,
          followUp,
          timestamp: activeCall.completedAt ?? Date.now(),
          status
        },
        ...prev
      ];
    });
  }, [activeCall]);

  const callsInProgress = !!activeCall && activeCall.status !== "completed" && activeCall.status !== "failed";
  const queuedContacts = contacts.filter((contact) => contact.status === "queued");

  const metrics = useMemo(() => {
    const totalCalls = callHistory.length + (activeCall && activeCall.status === "completed" ? 0 : 0);
    const positiveCalls = callHistory.filter((call) => call.status === "success").length;
    const completionRate = totalCalls > 0 ? Math.round((positiveCalls / totalCalls) * 100) : 0;
    const averageSentiment =
      callHistory.length > 0
        ? (callHistory.reduce((acc, call) => acc + call.sentimentScore, 0) / callHistory.length).toFixed(1)
        : "0.0";
    return {
      totalCalls,
      positiveCalls,
      completionRate,
      averageSentiment
    };
  }, [callHistory]);

  const startCall = (contact: Contact) => {
    if (callsInProgress) return;

    setContacts((prev) =>
      prev.map((entry) => (entry.id === contact.id ? { ...entry, status: "calling" } : entry))
    );

    const callId = `call-${Date.now()}`;
    const systemMessage: ConversationMessage = {
      id: `${callId}-dial`,
      speaker: "System",
      text: `Dialing ${contact.name} at ${contact.phone}...`,
      timestamp: Date.now()
    };

    setActiveCall({
      id: callId,
      contact,
      playbook: selectedPlaybook,
      status: "connecting",
      startedAt: Date.now(),
      stepIndex: 0,
      conversation: [systemMessage],
      notes: ""
    });

    if (connectTimer.current) clearTimeout(connectTimer.current);
    connectTimer.current = setTimeout(() => {
      setActiveCall((previous) => {
        if (!previous || previous.id !== callId || previous.status !== "connecting") return previous;
        const connectedMessage: ConversationMessage = {
          id: `${callId}-connected`,
          speaker: "System",
          text: "Lead joined the call. Beginning scripted flow.",
          timestamp: Date.now()
        };
        return {
          ...previous,
          status: "in-progress",
          conversation: [...previous.conversation, connectedMessage]
        };
      });
    }, 1500);
  };

  const endCall = (outcome?: string) => {
    if (!activeCall) return;
    setActiveCall((previous) => {
      if (!previous) return previous;
      const closingMessage: ConversationMessage = {
        id: `${previous.id}-ended`,
        speaker: "System",
        text: "Call ended by agent.",
        timestamp: Date.now()
      };
      return {
        ...previous,
        status: "completed",
        completedAt: Date.now(),
        outcome: outcome ?? previous.outcome ?? previous.playbook.fallbackPlan,
        conversation: [...previous.conversation, closingMessage]
      };
    });
    if (typeof window !== "undefined") {
      window.speechSynthesis.cancel();
    }
    if (playbackTimer.current) {
      clearTimeout(playbackTimer.current);
    }
  };

  const updateNotes = (value: string) => {
    setActiveCall((previous) => (previous ? { ...previous, notes: value } : previous));
  };

  const setCallOutcome = (outcome: string) => {
    setActiveCall((previous) => (previous ? { ...previous, outcome } : previous));
  };

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.titleBlock}>
          <span className={styles.title}>AI Calling Agent Command Center</span>
          <span className={styles.subtitle}>
            Autonomously qualify leads, steer conversations with adaptive scripts, and capture outcomes without
            leaving this workspace. Pick a playbook, let Nova run the call, and focus on the next high-leverage action.
          </span>
        </div>
        <div className={styles.switcher}>
          {PLAYBOOKS.map((playbook) => (
            <button
              key={playbook.id}
              className={`${styles.switchButton} ${
                selectedPlaybookId === playbook.id ? styles.switchButtonActive : ""
              }`}
              onClick={() => setSelectedPlaybookId(playbook.id)}
            >
              {playbook.name.split(" ")[0]}
            </button>
          ))}
        </div>
      </header>

      <div className={styles.shell}>
        <section className={styles.panel}>
          <div className={styles.panelHeader}>
            <div>
              <div className={styles.panelTitle}>Call Queue</div>
              <div className={styles.panelSubtitle}>
                Prioritized by intent signals, enriched with context for Nova to execute.
              </div>
            </div>
            <div className={styles.badge}>
              {callsInProgress ? "Call live" : "Ready"} · {queuedContacts.length} in queue
            </div>
          </div>

          <div className={styles.queue}>
            {contacts.map((contact) => (
              <article key={contact.id} className={styles.callCard}>
                <div className={styles.callCardHeader}>
                  <span className={styles.contactName}>{contact.name}</span>
                  <span className={styles.statusChip}>
                    {contact.status === "calling"
                      ? "In Progress"
                      : contact.status === "completed"
                      ? "Completed"
                      : "Queued"}
                  </span>
                </div>
                <div className={styles.contactMeta}>
                  <span>{contact.role} · {contact.company}</span>
                  <span>{contact.timezone}</span>
                  <span>Priority: {contact.priority.toUpperCase()}</span>
                </div>
                <div className={styles.agenda}>
                  <strong>Pain Points</strong>
                  {contact.painPoints.map((point, index) => (
                    <div key={`${contact.id}-pain-${index}`} className={styles.agendaRow}>
                      <div className={styles.agendaIndex}>{index + 1}</div>
                      <span>{point}</span>
                    </div>
                  ))}
                </div>
                <div className={styles.agenda}>
                  <strong>Agent Objectives</strong>
                  {contact.tasks.map((task, index) => (
                    <div key={`${contact.id}-task-${index}`} className={styles.agendaRow}>
                      <div className={styles.agendaIndex}>{index + 1}</div>
                      <span>{task}</span>
                    </div>
                  ))}
                </div>
                <div style={{ display: "flex", gap: "12px", justifyContent: "flex-end" }}>
                  <button
                    className={styles.buttonGhost}
                    onClick={() => {
                      setContacts((prev) =>
                        prev.map((entry) =>
                          entry.id === contact.id ? { ...entry, status: "skipped" } : entry
                        )
                      );
                    }}
                    disabled={contact.status !== "queued"}
                  >
                    Skip
                  </button>
                  <button
                    className={styles.buttonPrimary}
                    onClick={() => startCall(contact)}
                    disabled={callsInProgress || contact.status !== "queued"}
                  >
                    Start Call
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        <aside className={styles.panel}>
          <div className={styles.panelHeader}>
            <div>
              <div className={styles.panelTitle}>Call Intelligence</div>
              <div className={styles.panelSubtitle}>
                Performance insights generated after each autonomous conversation.
              </div>
            </div>
            <button
              className={styles.buttonGhost}
              onClick={() => setVoiceEnabled((previous) => !previous)}
            >
              {voiceEnabled ? "Mute Voice" : "Enable Voice"}
            </button>
          </div>

          <div className={styles.metrics}>
                    <div className={styles.metricCard}>
              <span className={styles.metricValue}>{metrics.totalCalls}</span>
              <span className={styles.metricLabel}>Logged Calls Today</span>
            </div>
            <div className={styles.metricCard}>
              <span className={styles.metricValue}>{metrics.completionRate}%</span>
              <span className={styles.metricLabel}>Positive Outcome Rate</span>
            </div>
            <div className={styles.metricCard}>
              <span className={styles.metricValue}>{metrics.positiveCalls}</span>
              <span className={styles.metricLabel}>Warm Outcomes</span>
            </div>
            <div className={styles.metricCard}>
              <span className={styles.metricValue}>{metrics.averageSentiment}</span>
              <span className={styles.metricLabel}>Avg Sentiment Score</span>
            </div>
          </div>

          <div className={styles.card} style={{ marginTop: "18px" }}>
            <div className={styles.cardTitle}>AI Assist Suggestions</div>
            <ul style={{ margin: 0, paddingLeft: "18px", color: "rgba(235, 241, 255, 0.7)", lineHeight: 1.6 }}>
              <li>Auto-generate recap emails with extracted commitments in one click.</li>
              <li>Sync decision signals into CRM fields and trigger playbook alerts.</li>
              <li>Surface follow-up packages based on the detected buying stage.</li>
            </ul>
          </div>
        </aside>

        <section className={styles.panel} style={{ gridColumn: "span 1 / span 1" }}>
          <div className={styles.panelHeader}>
            <div>
              <div className={styles.panelTitle}>Active Call Workspace</div>
              <div className={styles.panelSubtitle}>
                Adaptive script, live transcript, and notes capture stay in sync while Nova runs the call.
              </div>
            </div>
            {activeCall ? (
              <span className={styles.badge}>
                {activeCall.status === "connecting"
                  ? "Connecting..."
                  : activeCall.status === "in-progress"
                  ? "Live"
                  : "Complete"}
              </span>
            ) : (
              <span className={styles.badge}>Awaiting next call</span>
            )}
          </div>

          {activeCall ? (
            <div className={styles.callBody}>
              <div className={styles.split}>
                <div className={styles.card}>
                  <div className={styles.cardTitle}>Playbook Snapshot</div>
                    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                      <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                      <span style={{ fontWeight: 600 }}>{playbookForDisplay.name}</span>
                      <span style={{ color: "rgba(235, 241, 255, 0.7)", fontSize: "14px", lineHeight: 1.5 }}>
                        {playbookForDisplay.description}
                      </span>
                    </div>
                    <div className={styles.agenda}>
                      <strong>Discovery Focus</strong>
                      {playbookForDisplay.discoveryQuestions.map((question, index) => (
                        <div key={`dq-${playbookForDisplay.id}-${index}`} className={styles.agendaRow}>
                          <div className={styles.agendaIndex}>{index + 1}</div>
                          <span>{question}</span>
                        </div>
                      ))}
                    </div>
                    <div className={styles.agenda}>
                      <strong>Signals to Capture</strong>
                      {playbookForDisplay.keySignals.map((signal, index) => (
                        <div key={`signal-${playbookForDisplay.id}-${index}`} className={styles.agendaRow}>
                          <div className={styles.agendaIndex}>{index + 1}</div>
                          <span>{signal}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className={styles.card}>
                  <div className={styles.cardTitle}>Conversation Script</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                    {activeCall.playbook.steps.map((step, index) => (
                      <div
                        key={`${activeCall.playbook.id}-${step.id}`}
                        className={`${styles.scriptStep} ${
                          index === activeCall.stepIndex ? styles.scriptActive : ""
                        }`}
                      >
                        <div>
                          <div className={styles.scriptSpeaker}>{step.speaker}</div>
                          <div style={{ color: "rgba(235, 241, 255, 0.85)" }}>
                            {hydrateTemplate(step.text, activeCall.contact)}
                          </div>
                          {step.objective && (
                            <div style={{ fontSize: "12px", color: "rgba(235, 241, 255, 0.55)", marginTop: "6px" }}>
                              Objective: {step.objective}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className={styles.split}>
                <div className={styles.card}>
                  <div className={styles.cardTitle}>Live Transcript</div>
                  <div className={styles.transcript}>
                    {activeCall.conversation.map((message) => {
                      const sentimentInfo = sentimentToLabel(message.sentiment);
                      const messageClass =
                        message.speaker === "Agent"
                          ? styles.messageAgent
                          : message.speaker === "Lead"
                          ? styles.messageLead
                          : undefined;

                      return (
                        <div key={message.id} className={`${styles.message} ${messageClass ?? ""}`}>
                          <div className={styles.messageHeader}>
                            <span>
                              {message.speaker} · {formatTime(message.timestamp)}
                            </span>
                            {message.sentiment && (
                              <span className={`${styles.sentimentBadge} ${sentimentInfo.style}`}>
                                {sentimentInfo.label}
                              </span>
                            )}
                          </div>
                          <span>{message.text}</span>
                        </div>
                      );
                    })}
                    <div ref={transcriptEndRef} />
                  </div>
                </div>

                <div className={styles.card}>
                  <div className={styles.cardTitle}>Agent Notes & Outcomes</div>
                  <textarea
                    className={styles.notesArea}
                    value={activeCall.notes}
                    onChange={(event) => updateNotes(event.target.value)}
                    placeholder="Capture commitments, blockers, and context Nova should sync back to the workspace."
                  />
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                    <button
                      className={styles.buttonGhost}
                      onClick={() => setCallOutcome(playbookForDisplay.successCallToAction)}
                    >
                      Mark as Success
                    </button>
                    <button
                      className={styles.buttonGhost}
                      onClick={() => setCallOutcome(playbookForDisplay.fallbackPlan)}
                    >
                      Needs Follow-up
                    </button>
                    <button className={styles.buttonPrimary} onClick={() => endCall()}>
                      End Call
                    </button>
                  </div>
                  {activeCall.outcome && (
                    <div
                      style={{
                        marginTop: "12px",
                        padding: "12px",
                        borderRadius: "12px",
                        background: "rgba(255, 255, 255, 0.05)",
                        border: "1px solid rgba(255, 255, 255, 0.08)",
                        fontSize: "14px",
                        color: "rgba(235, 241, 255, 0.75)"
                      }}
                    >
                      Outcome set to: <strong>{activeCall.outcome}</strong>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className={styles.noState}>
              queue a lead to see Nova run the full call autonomously — scripts, sentiment, and outputs show up here.
            </div>
          )}
        </section>

        <section className={styles.panel}>
          <div className={styles.panelHeader}>
            <div>
              <div className={styles.panelTitle}>Recent Call Outcomes</div>
              <div className={styles.panelSubtitle}>
                Auto-generated summaries ready to sync with CRM, Slack, and downstream workflows.
              </div>
            </div>
          </div>
          {callHistory.length === 0 ? (
            <div className={styles.noState}>Completed calls will appear here with instant summaries.</div>
          ) : (
            <div className={styles.history}>
              {callHistory.map((call) => (
                <article key={call.id} className={styles.historyItem}>
                  <div className={styles.historyHeader}>
                    <span>
                      {call.contactName} · {call.company}
                    </span>
                    <span style={{ fontSize: "13px", color: "rgba(235, 241, 255, 0.6)" }}>
                      {formatTime(call.timestamp)}
                    </span>
                  </div>
                  <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", fontSize: "13px" }}>
                    <span className={styles.badge}>{call.status.toUpperCase()}</span>
                    <span className={styles.badge}>Sentiment · {call.sentimentScore}</span>
                  </div>
                  <div className={styles.historyNotes}>Outcome: {call.outcome}</div>
                  <div className={styles.historyNotes}>{call.notes}</div>
                  <div className={styles.historyNotes}>
                    Recommended follow-up: <strong>{call.followUp}</strong>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
