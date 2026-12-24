# Task: Establish Project Context and Adopt OpenSpec

You are acting as a **Senior Software Architect and AI Development Infrastructure Engineer**.

Your task is to thoroughly understand this repository, establish a reliable project knowledge base, and integrate OpenSpec into the existing agentic development workflow.

The project is a **framework-independent JavaScript and TypeScript ecosystem**. It already uses agentic development practices, including `AGENTS.md` and potentially other agent-specific instruction files, project documentation, architectural decisions, development guidelines, and conventions.

The objective is to transition toward specification-driven, agentic development using OpenSpec without losing existing knowledge, architectural consistency, or established development practices.

This is primarily a **project discovery, documentation, and configuration task**. Do not implement new product features or refactor application code.

---

## 1. Guiding principles

Follow these principles throughout the task:

1. **Understand before documenting.** Never generate project documentation based on assumptions or superficial inspection.
2. **Preserve existing knowledge.** Existing documentation and agent instructions may contain important architectural decisions that are not obvious from the source code.
3. **Code is evidence.** Verify documented behavior and architectural claims against the actual implementation whenever possible.
4. **Do not invent requirements.** Distinguish implemented capabilities, documented intentions, planned functionality, and inferred architectural principles.
5. **Avoid duplication.** Establish clear responsibilities for each documentation and configuration file.
6. **Keep context maintainable.** Project-wide agent context should be concise, relevant, and durable.
7. **Preserve framework independence.** Do not introduce assumptions about particular frameworks, runtimes, or tooling unless they are actually part of the project.
8. **Respect existing conventions.** Do not unnecessarily rename, relocate, rewrite, or delete existing documentation.
9. **Make uncertainty explicit.** Record unresolved questions instead of silently making architectural decisions.
10. **Do not implement features.** This task establishes the foundation for future specification-driven development.

---

## 2. Phase 1 — Repository discovery

Start by examining the repository comprehensively.

Do not modify anything during this phase.

### 2.1 Repository structure

Inspect:

- Repository directory structure.
- Package organization and boundaries.
- JavaScript and TypeScript source code.
- Package manifests (`package.json`).
- Workspace and monorepo configuration, if applicable.
- Build systems and scripts.
- Testing infrastructure.
- Linting, formatting, and type-checking configuration.
- Documentation directories.
- Examples, demos, and integration projects.
- CI/CD workflows.
- Release and versioning configuration.
- Dependency management.
- Public APIs and package exports.

Identify whether the ecosystem consists of independent packages, interconnected libraries, tooling, applications, or a combination.

### 2.2 Existing agentic development infrastructure

Identify all existing agent instructions and AI development resources, including:

- `AGENTS.md` files at repository and subdirectory levels.
- `CLAUDE.md` and equivalent files, if present.
- GitHub Copilot instructions.
- Cursor rules.
- Codex configuration and instruction files.
- Other AI-specific configuration.
- Existing prompts, skills, workflows, and automation.
- Any existing OpenSpec configuration or artifacts.

Understand the instruction hierarchy and determine which instructions apply globally and which apply to particular packages or directories.

Pay particular attention to existing rules concerning:

- Architectural boundaries.
- Coding conventions.
- API compatibility.
- Testing requirements.
- Dependency management.
- Package independence.
- Build and release processes.
- Documentation requirements.
- Development workflows.

### 2.3 Existing project knowledge

Read the relevant documentation thoroughly.

Look for:

- Project vision and goals.
- Architectural principles.
- Design decisions and their rationale.
- Package responsibilities.
- Public API contracts.
- Dependency relationships.
- Extension mechanisms.
- Development conventions.
- Known limitations.
- Roadmaps and planned capabilities.

Identify inconsistencies between documentation and implementation.

Do not automatically treat outdated documentation as authoritative.

### 2.4 Build a mental model

Before proceeding, establish a coherent understanding of:

1. What the project is.
2. What problems it solves.
3. Its intended users and use cases.
4. Its architectural structure.
5. Its major capabilities.
6. How its packages interact.
7. Its public contracts.
8. Its design philosophy.
9. Its development and release lifecycle.
10. Its current limitations and future direction.

The objective is to understand the ecosystem as a whole, not merely individual packages.

---

## 3. Phase 2 — Establish the project knowledge model

Based on repository discovery, organize the knowledge into the following conceptual categories.

### A. Project identity

- Vision and purpose.
- Scope and boundaries.
- Core concepts.
- Intended use cases.
- Framework and runtime independence requirements.

### B. Architecture

- Overall architecture.
- Architectural principles.
- Package responsibilities.
- Dependency relationships.
- Internal and external boundaries.
- Extension mechanisms.
- Architectural constraints.

### C. Capabilities

- Existing capabilities.
- Public APIs.
- Observable behaviors.
- Supported integrations.
- Configuration mechanisms.
- Extension points.

### D. Engineering conventions

- Coding standards.
- TypeScript and JavaScript conventions.
- Testing strategy.
- Build and packaging.
- Compatibility requirements.
- Documentation standards.

### E. Development lifecycle

- Development workflow.
- Validation and verification.
- Release process.
- Versioning.
- Dependency updates.
- Contribution conventions.

### F. Decisions and constraints

- Established architectural decisions.
- Important design rationale.
- Technical constraints.
- Compatibility commitments.
- Known limitations.
- Unresolved questions.

For each important piece of knowledge, distinguish between:

- Verified implementation fact.
- Explicitly documented decision.
- Established project convention.
- Intended but not yet implemented functionality.
- Inference requiring confirmation.

Do not turn assumptions into requirements.

---

## 4. Phase 3 — Initialize and configure OpenSpec

First, determine whether OpenSpec is already installed and initialized.

Inspect the installed CLI version and consult the documentation corresponding to that version.

Use the official OpenSpec documentation:
https://openspec.dev/docs/

Do not assume that instructions from older OpenSpec versions remain valid.

If OpenSpec is not initialized, initialize it using the appropriate CLI workflow and preserve existing repository configuration.

If it is already initialized, inspect its current configuration and artifacts before making changes.

Use the standard `spec-driven` schema unless the existing project has a clearly justified reason for a different workflow.

### 4.1 OpenSpec configuration

Create or update:

`openspec/config.yaml`

Configure the project context and workflow guidance.

The configuration should:

- Identify the project accurately.
- Describe its technology and architectural characteristics.
- Capture essential architectural constraints.
- Establish specification-writing conventions.
- Ensure proposed changes respect existing capabilities and contracts.
- Encourage backward compatibility where appropriate.
- Require verification against existing implementation.
- Require appropriate tests for behavior changes.

Use the appropriate OpenSpec configuration sections:

- `context`
- `rules`
- `operations`

Keep the global context concise. Do not copy entire documentation files into it.

Use artifact-specific rules for detailed requirements concerning proposals, specifications, designs, and tasks.

Use operation guidance for implementation and archival conventions.

### 4.2 OpenSpec project structure

Establish the appropriate structure:

`openspec/`
- `config.yaml`
- `specs/`
- `changes/`
- `changes/archive/`

Respect the structure generated by the installed OpenSpec version.

Do not create custom schemas, custom workflows, or unnecessary configuration files without a demonstrated need.

---

## 5. Phase 4 — Establish the baseline specifications

This is one of the most important parts of the task.

The existing project must be represented by OpenSpec specifications describing its **current implemented capabilities**.

These are not proposals for new functionality.

Explore the architecture and identify meaningful capability boundaries.

Organize specifications by capability or domain rather than mechanically creating one specification per source file or package.

For each capability, create an appropriate:

`openspec/specs/<capability>/spec.md`

Specifications should describe:

- Capability purpose.
- Observable behavior.
- Functional requirements.
- Important constraints.
- Relevant interfaces and contracts.
- Dependencies on other capabilities.
- Important edge cases.

Use OpenSpec's required requirement and scenario conventions, including appropriate Given/When/Then scenarios.

### Specification quality requirements

Specifications must:

1. Describe actual existing behavior.
2. Be understandable without reading the implementation.
3. Avoid implementation details unless they are essential to defining a contract.
4. Avoid duplicating entire API documentation.
5. Describe meaningful externally observable behavior.
6. Identify important constraints and compatibility requirements.
7. Avoid speculative future requirements.

Do not create excessively granular specifications.

A specification should represent a coherent capability that can be independently understood, discussed, modified, and verified.

Where appropriate, use multiple specifications to represent different capabilities within a package or across package boundaries.

### Important distinction

Do not confuse:

- A package with a capability.
- A source module with a specification.
- An architectural decision with a functional requirement.
- A future intention with an existing behavior.

Use the project's actual architecture to determine the appropriate specification boundaries.

---

## 6. Phase 5 — Integrate existing agent instructions

OpenSpec should complement the existing agentic development infrastructure.

Review all existing `AGENTS.md` files and related instructions.

Establish clear responsibilities:

**Existing agent instructions**

Should continue to govern general repository operations, coding conventions, implementation practices, testing, and other agent-specific behavior.

**OpenSpec configuration**

Should govern specification-driven planning, project context, artifact conventions, and OpenSpec workflow guidance.

**OpenSpec specifications**

Should describe the current system capabilities and their expected behavior.

**OpenSpec changes**

Should describe proposed modifications to existing or new capabilities.

Avoid copying all existing `AGENTS.md` content into `openspec/config.yaml`.

Instead:

- Preserve useful existing instructions.
- Remove only genuinely redundant or obsolete instructions.
- Introduce references between documentation where helpful.
- Avoid conflicting instructions.
- Ensure agents know when to use OpenSpec.
- Ensure agents do not bypass established engineering requirements when implementing OpenSpec tasks.

If OpenSpec initialization modifies existing instruction files, carefully review those modifications.

Never use destructive initialization or upgrade options without first examining their effects.

---

## 7. Phase 6 — Documentation relationships

Establish a clear documentation architecture.

Determine which information belongs in:

| Resource | Responsibility |
|---|---|
| README | Project introduction and entry point |
| Architecture documentation | Structural and architectural explanations |
| Design documentation | Important design decisions and rationale |
| API documentation | Public interfaces and usage |
| AGENTS.md | General AI agent instructions |
| openspec/config.yaml | Concise context and OpenSpec workflow rules |
| openspec/specs/ | Current system capabilities and requirements |
| openspec/changes/ | Proposed changes and their implementation plans |

This is a conceptual responsibility table, not a requirement to create every listed file.

Reuse existing documentation where possible.

If existing documentation already describes the architecture or design philosophy, reference it rather than duplicating it.

Preserve detailed architectural rationale that cannot be adequately represented by concise OpenSpec context.

---

## 8. Phase 7 — Validate the result

After making the changes:

### 8.1 Validate OpenSpec

Use the CLI commands supported by the installed version.

At minimum:

- Validate OpenSpec configuration.
- Validate baseline specifications.
- Check specification structure and syntax.
- Check for broken references.
- Check consistency between specifications.
- Check that no accidental change proposals were introduced.

### 8.2 Validate repository integration

Verify:

- Existing agent instructions remain intact.
- No conflicting instructions were introduced.
- No existing project documentation was unnecessarily removed.
- No source code or package configuration was unintentionally modified.
- All specifications accurately reflect the implementation.
- OpenSpec workflows are discoverable by the configured AI development tools.

### 8.3 Check completeness

Ask yourself:

- Can a new AI agent understand the project using the established context?
- Can an agent identify the existing capabilities without reverse-engineering the entire codebase?
- Can an agent propose a new capability without violating existing architectural principles?
- Can an agent understand which packages and APIs are affected by a change?
- Can the project evolve through OpenSpec without duplicating existing documentation?
- Is the relationship between AGENTS.md and OpenSpec unambiguous?

Address any problems you discover.

---

## 9. Restrictions

These restrictions are mandatory:

- Do not implement product features.
- Do not refactor source code.
- Do not change public APIs.
- Do not change package dependencies.
- Do not introduce new frameworks.
- Do not rewrite the entire documentation.
- Do not discard existing architectural decisions.
- Do not create speculative specifications.
- Do not create artificial OpenSpec changes just to demonstrate the workflow.
- Do not blindly accept generated OpenSpec instructions or configuration.
- Do not assume all packages have the same development conventions.
- Do not create excessive documentation merely to make the repository appear comprehensive.

If a significant architectural ambiguity prevents accurate documentation, record it as an open question rather than making an arbitrary decision.

---

## 10. Final deliverables

When finished, provide a structured report containing:

### A. Project understanding

Summarize your understanding of:

- Project vision and purpose.
- Architecture.
- Main packages and their responsibilities.
- Core capabilities.
- Important architectural principles.
- Development workflow.

### B. OpenSpec structure

Show the resulting OpenSpec directory tree.

Explain the purpose and boundaries of each created or modified resource.

### C. Baseline specifications

List all created specifications and explain what capabilities they describe.

Indicate whether each specification reflects verified implementation or contains unresolved assumptions.

### D. Agentic development integration

Explain:

- How OpenSpec integrates with existing AGENTS.md instructions.
- What responsibilities remain with existing instructions.
- What responsibilities now belong to OpenSpec.
- How future changes should be proposed, specified, implemented, verified, and archived.

### E. Changes made

List all files created, modified, or removed.

For modified files, explain the reason for each change.

### F. Validation results

Report the commands executed and their results.

Identify any remaining inconsistencies, uncertainties, or limitations.

### G. Recommendations

Identify opportunities to improve the project's specification-driven development process in subsequent iterations.

Do not implement these additional improvements as part of this task.

---

## 11. Definition of success

The task is complete when the repository has a reliable, maintainable OpenSpec foundation that accurately reflects the existing project.

A new AI agent should be able to:

1. Understand what the project is and what it is trying to achieve.
2. Understand its architecture and important design constraints.
3. Discover existing capabilities through baseline specifications.
4. Follow established engineering and agent instructions.
5. Propose changes using OpenSpec.
6. Implement changes without violating existing contracts.
7. Keep specifications synchronized with the evolving implementation.

**The ultimate objective is not to maximize the amount of documentation. It is to establish a coherent, trustworthy body of project knowledge that enables consistent, specification-driven collaboration between developers and AI agents.**

Proceed methodically. Prioritize understanding, semantic accuracy, and long-term maintainability over speed.