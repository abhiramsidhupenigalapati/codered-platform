import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Upload,
  GitBranch,
  Search,
  Activity,
  BrainCircuit,
  Network,
  Code2,
  Sparkles,
  ShieldCheck,
  Zap,
  ChevronRight,
} from "lucide-react";

import NetworkBackground from "../components/networkbackground";

const features = [
  {
    icon: Network,
    title: "Dependency Graph",
    description:
      "Visualize how functions, classes and modules connect throughout your codebase.",
  },
  {
    icon: Search,
    title: "Function Explorer",
    description:
      "Explore individual functions, inspect their logic and understand their relationships.",
  },
  {
    icon: GitBranch,
    title: "Change Impact Analysis",
    description:
      "Identify dependencies and understand which parts of your project are affected by changes.",
  },
  {
    icon: Activity,
    title: "Execution Flow",
    description:
      "Follow the execution path and discover how different components interact.",
  },
  {
    icon: BrainCircuit,
    title: "AI Code Assistant",
    description:
      "Ask questions about your code and get intelligent explanations of complex relationships.",
  },
  {
    icon: Code2,
    title: "Real AST Parsing",
    description:
      "Analyze source code structure and extract meaningful information from your project.",
  },
];

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <div className="relative isolate min-h-screen overflow-hidden bg-[#080414] text-white">

      {/* Animated connected-node background */}
      <NetworkBackground />

      {/* Background glow effects */}
      <div className="pointer-events-none fixed inset-0 -z-0 overflow-hidden">
        <div className="absolute -left-40 top-20 h-96 w-96 rounded-full bg-purple-700/20 blur-[130px]" />
        <div className="absolute -right-40 top-60 h-96 w-96 rounded-full bg-fuchsia-600/15 blur-[130px]" />
        <div className="absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-violet-700/15 blur-[120px]" />
      </div>

      <div className="relative z-10">

        {/* NAVBAR */}
        <header className="sticky top-0 z-50 border-b border-purple-500/15 bg-[#080414]/80 backdrop-blur-xl">
          <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 lg:px-10">

            <div
              className="flex cursor-pointer items-center gap-3"
              onClick={() => navigate("/")}
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-purple-500 to-fuchsia-600 shadow-lg shadow-purple-500/30">
                <Code2 size={23} className="text-white" />
              </div>

              <span className="text-2xl font-black tracking-[0.12em]">
                SYNTARA
              </span>
            </div>

            <div className="hidden items-center gap-9 md:flex">
              <a href="#home" className="text-sm text-gray-300 transition hover:text-purple-300">
                Home
              </a>
              <a href="#features" className="text-sm text-gray-300 transition hover:text-purple-300">
                Features
              </a>
              <button
                onClick={() => navigate("/dashboard")}
                className="text-sm text-gray-300 transition hover:text-purple-300"
              >
                Dashboard
              </button>
            </div>

            <button
              onClick={() => navigate("/upload")}
              className="flex items-center gap-2 rounded-full bg-gradient-to-r from-purple-600 to-fuchsia-600 px-5 py-2.5 text-sm font-semibold shadow-lg shadow-purple-500/25 transition duration-300 hover:scale-105 hover:shadow-purple-500/50"
            >
              Get Started
              <ArrowRight size={16} />
            </button>

          </nav>
        </header>

        {/* HERO SECTION */}
        <main id="home">

          <section className="relative mx-auto flex min-h-[690px] max-w-7xl flex-col items-center justify-center px-6 py-24 text-center">

            {/* Welcome animation */}
            <div className="mb-9 flex flex-wrap justify-center gap-1">
              {"WELCOME TO SYNTARA".split("").map((letter, index) => (
                <span
                  key={index}
                  className="animate-[welcome_0.5s_ease-out_both] text-xs font-bold tracking-[0.22em] text-purple-300 sm:text-sm"
                  style={{ animationDelay: `${index * 0.045}s` }}
                >
                  {letter === " " ? "\u00A0" : letter}
                </span>
              ))}
            </div>

            {/* Badge */}
            <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-purple-400/30 bg-purple-500/10 px-5 py-2 text-sm text-purple-200 backdrop-blur-md">
              <Sparkles size={16} className="text-fuchsia-300" />
              AI-Powered Code Intelligence Platform
            </div>

            {/* Main heading */}
            <h1 className="max-w-5xl text-5xl font-black leading-[1.12] tracking-tight sm:text-6xl lg:text-7xl">
              Your code,
              <br />
              <span className="bg-gradient-to-r from-purple-400 via-fuchsia-300 to-violet-400 bg-clip-text text-transparent">
                understood.
              </span>
              <br />
              Your insights,
              <span className="bg-gradient-to-r from-violet-400 to-purple-300 bg-clip-text text-transparent">
                {" "}unlocked.
              </span>
            </h1>

            {/* Description */}
            <p className="mt-8 max-w-2xl text-base leading-8 text-gray-400 sm:text-lg">
              Transform complex codebases into clear, interactive visual
              insights. Explore dependencies, understand execution flows
              and discover how every component connects.
            </p>

            {/* CTA Buttons */}
            <div className="mt-11 flex flex-col items-center gap-4 sm:flex-row">

              <button
                onClick={() => navigate("/upload")}
                className="group flex items-center gap-3 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 px-8 py-4 font-bold text-white shadow-xl shadow-purple-600/30 transition duration-300 hover:-translate-y-1 hover:shadow-purple-500/50"
              >
                <Upload size={19} />
                Upload Repository
                <ArrowRight size={18} className="transition group-hover:translate-x-1" />
              </button>

              <button
                onClick={() => navigate("/dashboard")}
                className="flex items-center gap-3 rounded-xl border border-purple-400/30 bg-white/[0.04] px-8 py-4 font-semibold text-purple-100 backdrop-blur-md transition duration-300 hover:border-purple-400 hover:bg-purple-500/10"
              >
                View Projects
                <ChevronRight size={18} />
              </button>

            </div>

            {/* Trust indicators */}
            <div className="mt-12 flex flex-wrap items-center justify-center gap-7 text-xs text-gray-500 sm:text-sm">
              <span className="flex items-center gap-2">
                <ShieldCheck size={16} className="text-purple-400" />
                Intelligent Analysis
              </span>
              <span className="flex items-center gap-2">
                <Zap size={16} className="text-purple-400" />
                Interactive Visualization
              </span>
              <span className="flex items-center gap-2">
                <BrainCircuit size={16} className="text-purple-400" />
                AI-Assisted Insights
              </span>
            </div>

            {/* Bottom glow */}
            <div className="pointer-events-none absolute bottom-0 left-1/2 h-px w-2/3 -translate-x-1/2 bg-gradient-to-r from-transparent via-purple-500/60 to-transparent" />

          </section>

          {/* FEATURES SECTION */}
          <section
            id="features"
            className="mx-auto max-w-7xl px-6 pb-28 pt-20 lg:px-10"
          >

            <div className="mb-16 text-center">

              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-purple-500/20 bg-purple-500/10 px-4 py-2 text-xs font-semibold uppercase tracking-widest text-purple-300">
                <Sparkles size={14} />
                Powerful Capabilities
              </div>

              <h2 className="text-3xl font-bold sm:text-5xl">
                Everything you need to
                <br />
                <span className="bg-gradient-to-r from-purple-400 to-fuchsia-400 bg-clip-text text-transparent">
                  understand your code
                </span>
              </h2>

              <p className="mx-auto mt-5 max-w-2xl leading-7 text-gray-400">
                Go beyond reading source code. Discover the architecture,
                relationships and execution logic behind your software.
              </p>

            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">

              {features.map((feature, index) => {
                const Icon = feature.icon;

                return (
                  <div
                    key={feature.title}
                    className="group rounded-2xl border border-purple-500/20 bg-[#160D28]/75 p-7 backdrop-blur-xl transition duration-300 hover:-translate-y-2 hover:border-purple-400/60 hover:bg-[#21113A]/90 hover:shadow-2xl hover:shadow-purple-900/30"
                    style={{
                      animationDelay: `${index * 100}ms`,
                    }}
                  >

                    <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-purple-400/20 bg-gradient-to-br from-purple-600/30 to-fuchsia-600/20 text-purple-300 transition duration-300 group-hover:scale-110 group-hover:text-fuchsia-300">
                      <Icon size={27} />
                    </div>

                    <h3 className="mb-3 text-xl font-bold text-white transition group-hover:text-purple-300">
                      {feature.title}
                    </h3>

                    <p className="text-sm leading-7 text-gray-400">
                      {feature.description}
                    </p>

                    <div className="mt-6 flex items-center gap-2 text-sm font-semibold text-purple-400 opacity-0 transition group-hover:translate-x-1 group-hover:opacity-100">
                      Explore feature
                      <ArrowRight size={15} />
                    </div>

                  </div>
                );
              })}

            </div>
          </section>

          {/* BOTTOM CTA */}
          <section className="mx-auto max-w-6xl px-6 pb-28">
            <div className="relative overflow-hidden rounded-3xl border border-purple-400/20 bg-gradient-to-br from-[#24103F] via-[#180C2D] to-[#10091E] px-7 py-16 text-center sm:px-14">

              <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-purple-600/20 blur-[90px]" />

              <div className="relative z-10">
                <div className="mb-5 inline-flex rounded-full border border-purple-400/30 bg-purple-500/10 p-3 text-purple-300">
                  <Code2 size={25} />
                </div>

                <h2 className="text-3xl font-bold sm:text-4xl">
                  Ready to explore your code?
                </h2>

                <p className="mx-auto mt-5 max-w-xl text-gray-400">
                  Bring your repository to SYNTARA and uncover the
                  connections behind your code.
                </p>

                <button
                  onClick={() => navigate("/upload")}
                  className="mt-8 inline-flex items-center gap-3 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 px-8 py-4 font-bold shadow-lg shadow-purple-600/30 transition hover:scale-105"
                >
                  Start Exploring
                  <ArrowRight size={18} />
                </button>
              </div>

            </div>
          </section>

        </main>

        {/* FOOTER */}
        <footer className="border-t border-purple-500/15 bg-[#080414]/80 px-6 py-8">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 sm:flex-row">

            <div className="flex items-center gap-3">
              <Code2 size={20} className="text-purple-400" />
              <span className="font-bold tracking-widest">SYNTARA</span>
            </div>

            <p className="text-center text-xs text-gray-500">
              Intelligent code exploration. Simplified.
            </p>

            <p className="text-xs text-gray-600">
              © 2026 SYNTARA
            </p>

          </div>
        </footer>

      </div>

      {/* Welcome animation keyframes */}
      <style>{`
        @keyframes welcome {
          from {
            opacity: 0;
            transform: translateY(12px);
            filter: blur(5px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
            filter: blur(0);
          }
        }

        html {
          scroll-behavior: smooth;
        }
      `}</style>

    </div>
  );
            }
