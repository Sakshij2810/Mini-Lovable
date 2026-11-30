export const prompt21 = `


Build a small Task Manager CLI as an end-to-end test of this agent’s sub-agent delegation, file-write compaction, and conversation summarization.

Keep every file you create inside agent-e2e/. Do not change existing project files or perform unrelated work.

## 1. Test sub-agent delegation

Before implementation, call delegate_to_sub_agent exactly twice with separate, read-only tasks:

1. Ask one child to inspect the available runtime and package scripts, then recommend a suitable way to run the CLI. Do not ask it to edit files.
2. Ask the other child to turn the requirements below into a concise acceptance checklist. Do not ask it to edit files.

Use both reports when implementing. The child agents have fresh conversation histories, so include all details they need. They share this workspace; avoid assigning overlapping edits. Do not claim the two children ran in parallel.

## 2. Implement the CLI

Create a simple CLI that supports:

- Adding a task with a title.
- Listing tasks.
- Marking a task complete.
- Deleting a task.
- Saving tasks in a local JSON file.

Inspect the runtime first and use the simplest suitable implementation. Use separate write_file calls for the application files, with paths under agent-e2e/. Include a short README with usage instructions.

## 3. Test write-file compaction

Create three fixture files under agent-e2e/context-fixtures/. Each fixture must be a single line of at least 5,000 characters containing distinct, realistic task-manager acceptance scenarios.

Use write_file for these fixtures. Successful writes should be archived by the harness. Keep any archive paths and summaries that appear in the conversation; do not reproduce the full fixture contents in your final report.

## 4. Stress conversation history to test summarization

After the implementation and fixtures are complete, make **85 separate, read-only Bash tool calls**. Each call must run cat on exactly one fixture file. Rotate among the three fixtures. Do not combine several reads into one Bash command.

The fixture reads are intentionally repetitive: each output adds conversation history so the harness can reach its configured 80% context threshold. Do not replace this step with a shorter summary, a combined command, or a write command. Keep track of how many reads have completed, and continue the CLI work after any summarization event until the 85 reads and final checks are complete.

## 5. Finish and report evidence

Run the CLI checks appropriate to the runtime and verify the saved JSON behavior. Then report:

- The two child tasks and their findings.
- The files created and CLI checks performed, with actual results.
- The fixture archive paths visible in the conversation.
- How many separate fixture reads completed.
- Whether you directly observed a summarization event. If the chat does not expose that event, say it needs confirmation in the harness logs; do not claim summarization happened solely because this prompt requested it.

Do not invent results, archive paths, token counts, or compaction events.
`;

export const prompt2 = `


Build a polished task manager in a new outputs/taskflow-pro/ folder. Keep all changes inside it; don’t modify existing projects.

Use **Bun + Vite + React + TypeScript + Tailwind CSS**. Use React Router, Lucide icons, and Vitest with React Testing Library. Don’t use CDN scripts or plain HTML. If setup fails, report the command and error; don’t switch stacks.

Features: dashboard, Today, Upcoming, and Completed routes; responsive navigation; add, edit, complete/reopen, and delete tasks; title validation; due date, priority, and category; search; status/priority/category filters; sorting; useful empty states; dashboard counts; and localStorage persistence with invalid-data recovery. Make the UI modern, responsive, accessible, and subtly animated; respect reduced-motion preferences.

Use delegate_to_sub_agent exactly twice, sequentially, with full task context:

1. After scaffolding and defining shared types, have one child build reusable components only in src/components/.
2. Have the other build route pages only in src/pages/, using those types and components.

The main agent owns app state, persistence, routing, layout, integration, and tests. Keep file ownership separate; don’t claim parallel work.

Write tests for every feature, including CRUD, validation, persistence after remount, search, each filter, sorting, dashboard counts, routes, and empty states. Run tests, TypeScript checks, lint if configured, and bun run build. Fix failures before reporting completion. Do not use bare bun build.

Report the scaffold command, subagent assignments and findings, files/features, actual check results, and remaining manual checks. Never claim unverified success.


`;

export const prompt23 = `
Create a real React application named react-app-test inside the workspace’s outputs/ folder. Keep every file and change for this task inside outputs/react-app-test/. Do not modify anything outside that folder.

## Required setup

- Inspect the available Bun and Node/npm versions and the project’s package scripts.
- Initialize the app with **Vite and React**. Prefer Bun if it is available; otherwise use npm.
- Use the React TypeScript template if the available setup supports it.
- Install the app’s dependencies and confirm that package.json declares React, React DOM, Vite, and the required scripts.
- **Do not** build this as standalone HTML, use React from a CDN, or put the application implementation in plain script tags.
- The app must include React source files and a Vite entry point, such as src/App.tsx, src/main.tsx, and index.html.

If project scaffolding or dependency installation fails, stop and report the exact command and error. Do not silently fall back to plain HTML or a CDN implementation.

## Application

Build a polished, responsive task manager with:

- A form to add a task.
- A task list with clear completion status.
- Controls to complete and delete tasks.
- Empty-list and invalid-input states.
- Tasks saved in browser storage and restored after refresh.

Use React components and state for the application behavior. Keep the UI straightforward and accessible.

## Work sequence

1. Inspect the runtime and package scripts.
2. Scaffold the Vite React app inside outputs/react-app-test/.
3. Install dependencies from inside that folder.
4. Implement the task manager in the React source files.
5. Run the available build check from that folder.
6. Report the actual results.

Use Bash for scaffolding and package-manager commands. Use write_file for application source files. After a successful write, treat that file as complete; inspect it before making any necessary correction. Do not rewrite a file simply because its full content was archived.

## Final report

Include:

- The scaffold command and package manager used.
- The created file paths.
- Confirmation from package.json that this is a Vite React app.
- Build/check commands and their actual results.
- Any remaining issue or manual browser check.

Do not claim React was initialized, dependencies installed, or checks passed unless the logs confirm it.
`;

export const prompt12 = `
 create a "Task Management CLI version 2" folder first, and perform all following tasks inside that folder only.
Build a TypeScript Task Management CLI in the current workspace.

Requirements:
- Add, list, update, complete, and delete tasks.
- Support priorities (low, medium, high), categories, and due dates.
- Persist tasks in a JSON file.
- Validate inputs and handle corrupted storage safely.
- Add filtering and sorting.
- Write unit tests and a README.

Use separate files for types, storage, business logic, validation, CLI, and tests.

Inspect the workspace first. Implement incrementally, use tools to create files, run tests and type checks, and fix errors.

Preserve these decisions throughout the task:
- Use stable task IDs.
- Store dates in ISO 8601 format.
- Keep storage separate from business logic.
- Updating a task must preserve unchanged fields.
- Completing a task must not delete it.
- Sorting must not mutate the original collection.
- Never silently overwrite corrupted storage.

This is also a context-compaction stress test.

Continue working until implementation and verification are complete. Let normal work generate conversation history; do not create meaningless tool calls to inflate tokens.

After each actual compaction, ensure the original requirements, implementation decisions, completed work, and outstanding tasks survive.

In your final report, include:
1. Actual number of compaction cycles.
2. Whether requirements survived each cycle.
3. Tests and type-check results.
4. Estimated input tokens for every LLM request.
5. Actual input and completion tokens from Groq usage metadata, wherever available.
6. Estimation error percentage.
7. Main-agent and summarization request token counts separately.

Never fabricate token counts, test results, or compaction cycles. Do not change compaction logic just to pass this test.
`;
export const prompt11 = `
Create a multi-tool-test directory with three independent files: a.txt, b.txt, and c.txt.

Use separate write_file tool calls for all three files in the same assistant response, if supported. Then use bash to list the directory and verify their contents.

Do not combine the files into one tool call.
`;

export const prompt10 = `
   create a Task Manager CLI folder first, and perform all following tasks inside that folder only.
Build a small **Task Manager CLI** in the current directory using TypeScript.

Requirements:
1. Create "tasks.ts", "utils.ts", and "README.md".
2. Support adding, listing, completing, and deleting tasks.
3. Persist tasks in a local JSON file.
4. Validate user input and handle missing or corrupted data safely.
5. Keep the code modular and avoid unnecessary dependencies.
6. Include a few basic tests or a test script.

Workflow:
- First inspect the current directory and available runtime.
- Implement the application.
- Run it and test all four operations.
- Intentionally test invalid input and recover from any errors.
- Review the final files and verify everything works.

Do not stop after creating files. Execute and verify the implementation.
`;
export const prompt2old = `
 create  a new folder named Construction-Website first inside outputs folder, and perform all following tasks inside that folder only.
Build a modern, professional, responsive **construction company website**

### Requirements

Create a complete landing page for a fictional construction company named **BuildCraft Constructions**.

The website should include these sections:

1. **Home / Hero**
   - Strong headline and short description
   - Background construction-related image
   - "Get a Quote" and "Our Services" buttons

2. **About Us**
   - Company introduction
   - Experience, projects completed, and client satisfaction statistics

3. **Services**
   - Residential Construction
   - Commercial Construction
   - Renovation & Remodeling
   - Architecture & Planning
   - Each service should have an icon, title, and short description

4. **Why Choose Us**
   - Quality materials
   - Experienced team
   - On-time delivery
   - Transparent pricing

5. **Our Projects**
   - Display 3–4 sample construction projects with images and descriptions

6. **Contact Us**
   - Contact information
   - Contact form with name, email, phone, and message
   - Basic JavaScript form validation and success message

7. **Footer**
   - Company information
   - Quick navigation links
   - Contact details
   - Social media links

### Design Requirements
- Professional construction-industry design.
- Use a combination of dark charcoal, white, and construction orange.
- Modern typography, clean spacing, subtle shadows, and smooth hover effects.
- Fully responsive on desktop, tablet, and mobile.
- Use high-quality construction-related images.
- Add a responsive navigation bar with a working mobile hamburger menu.
- Add smooth scrolling between sections.
- Add a back-to-top button.

### Technical Requirements
- Use only HTML, CSS, and vanilla JavaScript.
- Create exactly these files:
  - index.html
  - style.css
  - script.js
- No frameworks or unnecessary dependencies.
- Keep the code clean, modular, and readable.

### Important Execution Rules
- Create and modify files only inside Construction-Website/.
- Do not modify or delete anything outside that folder.
- Inspect the existing local VS Code codebase before making changes.
- Do not overcomplicate the implementation.
- Ensure all navigation links, buttons, mobile menu, and form validation work.
- Run available checks and fix any errors before finishing.

At the end, report:
- Files created
- Features implemented
- Checks performed
- Any functionality that still needs manual browser testing.
`;

export const prompt2new = `

You are fixing the existing website in outputs/Construction-Website/. **Do not start a new version from scratch.** First inspect the existing index.html, style.css, and script.js, then make the smallest changes needed to correct and verify them.

## Scope

- Work only inside outputs/Construction-Website/.
- Keep exactly these three project files: index.html, style.css, and script.js.
- Do not create JSON, README, test, image, or other files in the project folder.
- Preserve the existing content and layout where they work. Don’t rewrite a file just to produce a different version.
- Prepare each file’s complete changes before writing it. Write each file at most once; allow only one corrective rewrite if a specific check fails. Do not keep rewriting the same file with alternate designs.

## Fix these known issues

1. Replace the Eiffel Tower hero image with a suitable construction-related image. Replace placeholder project images with construction-related images. Use working image URLs and descriptive alt text.
2. Make the “Why Choose Us” list use the CSS class that its styles target, or update the CSS selector to match the existing HTML.
3. Fix contact form field access. Do not use form.name.value; access controls safely, for example with form.elements.namedItem("name") or FormData.
4. Confirm the form validates name, email, phone, and message, and shows a visible success message without submitting to a nonexistent backend.
5. Check that the mobile menu, navigation links, smooth scrolling, and back-to-top button match the existing HTML IDs and work together.

## Keep the requested features

The page is for **BuildCraft Constructions** and must include:

- Home hero with headline, short description, “Get a Quote” and “Our Services” links.
- About section with company introduction and experience/project/client statistics.
- Four services: residential construction, commercial construction, renovation and remodeling, and architecture and planning.
- Why Choose Us points: quality materials, experienced team, on-time delivery, and transparent pricing.
- Three or four project cards with construction-related images and descriptions.
- Contact details and a form with name, email, phone, and message.
- Footer with company details, navigation, contact information, and social links.
- Dark charcoal, white, and construction orange styling; responsive layout; clear spacing; subtle shadows; and hover effects.

Use only HTML, CSS, and vanilla JavaScript. Keep the code readable and avoid unnecessary dependencies.

## Verify before finishing

After editing:

1. Confirm the folder contains exactly the three requested files.
2. Run node --check script.js from the project folder.
3. Inspect the HTML, CSS, and JavaScript to confirm section IDs, selectors, image sources, and event-handler IDs match.
4. If you cannot run a browser check, say so. Do not claim that the menu, form, or layout was browser-tested unless you actually tested it.

In your final response, list the files changed, the issues fixed, the checks actually run and their results, and anything that still needs manual browser testing.
`;
export const prompt9 = `
  create a to-do folder first, and perform all following tasks inside that folder only.
Create a simple, functional, responsive To-Do app. 

IMPORTANT:
- First create a new folder named "To-do".
- You have READ-ONLY access to the existing codebase.
- You may create, edit, and delete files ONLY inside the "To-do" folder.
- Never modify anything outside "To-do".

FEATURES:
- Add, edit, delete, and complete tasks.
- All, Active, and Completed filters.
- Basic task search.
- Save tasks using localStorage.

DESIGN:
- Clean, modern, minimal, responsive UI.

Keep the implementation simple. Do not overthink, overengineer, or spend excessive time reasoning. Use the existing stack where appropriate; otherwise use HTML, CSS, and Vanilla JavaScript.

Test the basic functionality and briefly report the files created and verification results.
`;

export const prompt3 = `
    search for outputs folder in current project, then create a compaction-test folder inside outputs folder, and perform all following tasks inside that compaction-test folder only.
use this compaction-test/ directory to test your context compaction and summarization system.

Perform these steps sequentially:

1. Create 10 separate Markdown files named module-01.md through module-10.md.
2. Each file should describe a different fictional software module, including its purpose, features, inputs, outputs, dependencies, and important design decisions. Keep each file around 50–70 words.
3. Use a separate write_file tool call for every file. Do not combine independent file writes.
4. After creating all files, inspect each file individually using a separate tool call. Do not combine the inspections.
5. Create README.md containing a concise index of all 10 modules.
6. Verify that all 11 files exist and that the README references every module.
7. Report the final verification results.

Important:
- Preserve all module details and design decisions throughout the task.
- Do not skip steps or claim verification without actually performing it.
- Keep tool outputs concise.
- Work only inside compaction-test/.
- Do not modify existing project files.
    `;

export const prompt5 = `Tell me who are you? and what tools access do you have?`;
export const prompt4 = `Please tell me whats written inside README.md file of this project.`;
export const prompt32 = `Can you create a new folder in this project outputs folder named Groq-Landing-Page create this folder first and perform all actions inside this folder only, and inside create 3 files: 1.html 2.css 3.js , and for now just create your favourite landing page using these files, make sure it looks like actual landing page with navbar, footer, contact, services, about-us sections.`;
