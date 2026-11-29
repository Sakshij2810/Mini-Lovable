# Mini-Lovable

An AI-powered application builder that turns natural-language ideas into working software through an agent workflow.

> **Project status:** Early prototype. The repository currently contains a Bun and TypeScript agent backend. The client interface and HTTP API are planned and are not implemented yet.

## Overview

Mini-Lovable is being developed as a full-stack AI application builder inspired by Lovable. The intended product flow is for a user to describe an application, have an AI agent plan and build it with tools, and review the resulting project.

The current prototype focuses on the agent engine:

- Runs a main agent loop with Groq as the model provider.
- Supports tool calls, including shell commands, file writing, and weather lookup.
- Can delegate work to sub-agents with a bounded depth.
- Groups conversation and tool messages and summarizes older history when context grows.
- Logs agent activity and context-compaction details to the terminal.

## Repository layout

```text
.
├── client/                      # Planned frontend; currently empty
├── Notes/                       # Project notes, architecture reference, and troubleshooting
└── server/
    ├── index.ts                 # Current CLI-style agent entry point
    ├── app.ts                   # Reserved for future server app setup
    ├── src/modules/agent/
    │   ├── config/              # Agent settings and model selection
    │   ├── context/             # Token estimates, message grouping, and compaction
    │   ├── core/                # Agent loop, Groq client, and tools
    │   ├── prompts/             # System, task, and summary prompts
    │   ├── sub-agent/           # Sub-agent execution and tool access
    │   └── utils/               # Terminal logging
    ├── src/api/                 # Planned API routes, controllers, and middleware
    ├── src/database/            # Planned database integration
    └── tests/                   # Test scaffolding and integration test files
```

The target architecture is a modular monolith: the HTTP server will expose API endpoints and invoke the agent as an internal server module. The agent should remain independent of HTTP so it can also be used by a CLI or background worker later.

## Requirements

- [Bun](https://bun.sh/) (the project was initialized with Bun 1.4.4)
- A Groq API key

## Setup

```bash
cd server
bun install
```

Create `server/.env` and add your Groq API key:

```dotenv
GROQ_API_KEY=your_groq_api_key
```

Keep `.env` private and do not commit API keys. The model is currently selected in `src/modules/agent/config/models.ts`.

## Run the agent prototype

From the `server/` directory:

```bash
bun run dev
```

The current entry point runs the preconfigured task in `src/modules/agent/core/main-agent-loop/agent.factory.ts`. It does not yet accept tasks from a web client.

## Available scripts

Run these from `server/`:

```bash
bun run start       # Run the agent once
bun run dev         # Run with Bun watch mode
bun run typecheck   # Run the configured type check
```

## Roadmap

- Build the client application interface.
- Turn the server entry point into an HTTP API entry point.
- Add request validation, error handling, and API routes for agent tasks.
- Connect the API controller to an HTTP-independent agent service.
- Add persistence for users, projects, conversations, and generated files.
- Expand automated tests for the agent, tools, and API.

## License

No license has been added yet.
