# Keyboard distribution and offline embedding

## Purpose

Deliver `@pianorealm/keyboard` through a typed package root and local browser scripts for hosts including flashcards.

## Requirements

### Requirement: Package entry

The package SHALL expose `PianoKeyboard`, `normalizeNote`, `formatNote` and `classifyNote` as named ESM values with TypeScript declarations, no runtime dependencies and no exported private subpaths. ESM Ivory artwork SHALL resolve relative to the distributed module.

#### Scenario: Isolated consumer

- **GIVEN** the locally packed package is installed in a fresh project
- **WHEN** the consumer imports the package without a DOM
- **THEN** note utilities and synchronous non-Ivory SVG work and private module imports are blocked

### Requirement: Classic script installation

Each standalone script SHALL install `Pianorealm.Keyboard` with its static methods, preserve sibling properties and reuse a recognized same-version constructor. Incompatible namespaces, occupied unrecognized bindings, version conflicts and blocked installation SHALL fail without overwriting existing bindings.

#### Scenario: Repeated initialization

- **GIVEN** a namespace with an existing sibling
- **WHEN** the same classic script runs twice
- **THEN** the sibling is unchanged and the original constructor identity is retained

#### Scenario: Collision

- **GIVEN** an unrelated function already occupies `Pianorealm.Keyboard`
- **WHEN** a standalone script loads
- **THEN** installation throws and leaves that function intact

### Requirement: Offline editions

Both standard classic scripts SHALL embed both [Ivory variants](../ivory-rendering/spec.md). The vector-only classic edition SHALL omit photographic motion atlases and retain the other skins. Each edition works from one local script.

#### Scenario: Vector-only page

- **GIVEN** the page loads only `pianorealm-keyboard.ivory-vector.umd.min.js`
- **WHEN** a caller selects `ivory`
- **THEN** validation throws `RangeError` while `ivory-vector` remains available

### Requirement: Anki guide helper

The shipped card helper SHALL reuse the installed constructor or load local media, dispose its previous keyboards on reinitialization and ignore stale loads. These are host template behaviors.

#### Scenario: Reused reviewer

- **GIVEN** a prior card has a pending script load
- **WHEN** another card initializes before loading completes
- **THEN** only the current connected card is mounted

#### Scenario: Invalid card data

- **GIVEN** the helper has loaded the keyboard
- **WHEN** the current card contains an empty note field or more than twelve entries
- **THEN** the card displays an error instead of mounting a keyboard
