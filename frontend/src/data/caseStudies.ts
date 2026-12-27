export interface ArchitectureNode {
  stage: string;
  label: string;
  detail: string;
}

export interface ProjectCaseStudy {
  context: string;
  problem: string;
  architecture: ArchitectureNode[];
  tradeoffs: string[];
  limitations: string;
}

export const CASE_STUDIES: Record<string, ProjectCaseStudy> = {
  'quasar-ai-chatbot': {
    context: 'Built during the Decode Labs AI Internship (06/2026 - 07/2026)',
    problem:
      'Standard static Q&A interfaces cannot hold natural multi-turn conversations or adapt cleanly to structured domain context.',
    architecture: [
      {
        stage: '01 · Interface',
        label: 'Chainlit Chat UI',
        detail: 'Captures visitor prompts and renders formatted conversational turns in Python.',
      },
      {
        stage: '02 · Orchestration',
        label: 'Python Prompt Pipeline',
        detail: 'Structures system instructions, portfolio grounding context, and session history.',
      },
      {
        stage: '03 · Inference',
        label: 'LLM Generation + Fallback',
        detail: 'Queries generative models with ordered fallback handling when limits hit.',
      },
      {
        stage: '04 · Output',
        label: 'Streaming / Markdown Reply',
        detail: 'Delivers concise everyday responses back to the conversational interface.',
      },
    ],
    tradeoffs: [
      'Chose Python + Chainlit for rapid AI prototyping rather than building a custom WebSocket protocol from scratch.',
      'Enforced concise prompt constraints to prevent verbose formatting inside compact chat widgets.',
    ],
    limitations:
      'Dependent on external LLM API availability and rate limits; mitigated in the portfolio integration via a grounded local fallback.',
  },
  'decode-labs-career-predictor': {
    context: 'Built during the Decode Labs AI Internship (06/2026 - 07/2026)',
    problem:
      'Students exploring technical career paths often lack structured, data-backed feedback translating their profile attributes into role recommendations.',
    architecture: [
      {
        stage: '01 · Input',
        label: 'Web Form Features',
        detail: 'Collects academic background, skills, and interest signals from the user.',
      },
      {
        stage: '02 · Preprocessing',
        label: 'Feature Encoding',
        detail: 'Normalizes and maps categorical inputs into model-ready feature vectors.',
      },
      {
        stage: '03 · Model',
        label: 'ML Classification Pipeline',
        detail: 'Evaluates trained supervised model predictions across candidate career tracks.',
      },
      {
        stage: '04 · UI',
        label: 'Web Prediction View',
        detail: 'Presents predicted trajectory clearly inside an accessible web interface.',
      },
    ],
    tradeoffs: [
      'Prioritized interpretable tabular ML over opaque deep networks so input-to-career mapping stays explainable.',
      'Packaged preprocessing and inference together to avoid train/serve feature drift.',
    ],
    limitations:
      'Recommendation quality reflects the scope of the underlying training dataset rather than live job-market demand.',
  },
  'chronicle-blog-platform': {
    context: 'Developed alongside Pinnacle Labs Python Internship (06/2026 - 07/2026)',
    problem:
      'Writers and developers need a focused, distraction-free publishing platform that emphasizes typography, readability, and clean article layout.',
    architecture: [
      {
        stage: '01 · Frontend',
        label: 'Article Reader UI',
        detail: 'Responsive templates designed around clean reading hierarchy and visual contrast.',
      },
      {
        stage: '02 · Routing',
        label: 'Web App Controllers',
        detail: 'Handles article creation, listing, and detail views cleanly.',
      },
      {
        stage: '03 · Storage',
        label: 'Structured Post Store',
        detail: 'Maintains post metadata, content bodies, and publication layout.',
      },
      {
        stage: '04 · Delivery',
        label: 'Rendered Web Pages',
        detail: 'Serves articles smoothly across desktop and mobile viewports.',
      },
    ],
    tradeoffs: [
      'Kept the editorial layout clean and lightweight rather than overloading pages with heavy third-party widgets.',
      'Focused on clarity and responsive reading flow first.',
    ],
    limitations:
      'Designed primarily as a focused article showcase rather than a multi-tenant publishing CMS.',
  },
  'decode-labs-iris-classifier': {
    context: 'Built during the Decode Labs AI Internship (06/2026 - 07/2026)',
    problem:
      'Classic classification benchmarks often live solely in isolated notebooks instead of demonstrating an end-to-end deployable inference pipeline.',
    architecture: [
      {
        stage: '01 · Data & EDA',
        label: 'Iris Feature Analysis',
        detail: 'Explores sepal and petal distributions and class separability across 3 species.',
      },
      {
        stage: '02 · Training',
        label: 'Scikit-Learn Pipeline',
        detail: 'Trains and validates classification boundaries on benchmark measurements.',
      },
      {
        stage: '03 · API / Backend',
        label: 'Full-Stack Serving Layer',
        detail: 'Exposes real-time species inference from user-submitted measurements.',
      },
      {
        stage: '04 · Client',
        label: 'Interactive Classifier UI',
        detail: 'Displays predicted Iris species cleanly with immediate visual feedback.',
      },
    ],
    tradeoffs: [
      'Built as a full-stack web pipeline instead of a static Jupyter notebook to demonstrate production ML serving.',
      'Kept feature inputs explicit (4 continuous measurements) for transparent testing.',
    ],
    limitations:
      'Trained on the standard 150-sample Iris benchmark dataset, intended as a clean end-to-end ML pipeline demonstration.',
  },
  'scientific-desktop-calculator': {
    context: 'Desktop Software Engineering Project',
    problem:
      'Basic built-in calculators often lack streamlined keyboard ergonomics and clean dark-themed visual hierarchy for scientific expressions.',
    architecture: [
      {
        stage: '01 · Interface',
        label: 'Python Desktop GUI',
        detail: 'Responsive button grid, scientific function palette, and expression display.',
      },
      {
        stage: '02 · Parser',
        label: 'Expression Evaluation',
        detail: 'Validates and evaluates arithmetic, trigonometric, and scientific operations.',
      },
      {
        stage: '03 · State',
        label: 'Input & Error Guards',
        detail: 'Handles malformed expressions, division-by-zero, and clear/backspace transitions.',
      },
    ],
    tradeoffs: [
      'Built as a native desktop application in Python for snappy offline execution without browser overhead.',
      'Separated GUI event handling from mathematical evaluation logic.',
    ],
    limitations:
      'Targets local desktop execution rather than browser-based web deployment.',
  },
  'sales-dashboard': {
    context: 'Built during the SkillCred Summer Internship (07/2026 - 09/2026 · 3 Months)',
    problem:
      'Raw tabular sales records make it difficult for decision-makers to spot regional trends, category shifts, and revenue drivers quickly.',
    architecture: [
      {
        stage: '01 · Ingestion',
        label: 'Sales Dataset & Cleaning',
        detail: 'Loads and prepares structured sales dimensions (time, category, region, revenue).',
      },
      {
        stage: '02 · Aggregation',
        label: 'Python Analytics Engine',
        detail: 'Computes dynamic KPIs and slice-and-dice aggregations based on user filters.',
      },
      {
        stage: '03 · Visuals',
        label: 'Plotly Interactive Charts',
        detail: 'Renders zoomable, hover-responsive trend lines, category breakdowns, and comparisons.',
      },
      {
        stage: '04 · App',
        label: 'Streamlit Dashboard UI',
        detail: 'Provides interactive sidebar filters and multi-panel analytical layout.',
      },
    ],
    tradeoffs: [
      'Selected Streamlit + Plotly to iterate rapidly on rich interactive analytics directly in Python.',
      'Favored dynamic cross-filtering charts over static PDF exports.',
    ],
    limitations:
      'Designed around structured analytical datasets loaded into the Streamlit runtime rather than high-frequency streaming telemetry.',
  },
};
