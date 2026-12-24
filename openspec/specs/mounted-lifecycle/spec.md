# Mounted keyboard lifecycle and integration

## Purpose

Let hosts manage independent `PianoKeyboard` instances, observe changes and attach extensions through the public API.

## Requirements

### Requirement: Host ownership

One live keyboard SHALL own a given HTML container. `destroy()` SHALL stop observation, release owned resources and preserve unrelated host content. Repeated destruction outside dispatch is harmless. Other instance methods throw after destruction.

#### Scenario: Remount

- **GIVEN** two independent hosts and a keyboard in each
- **WHEN** a second constructor targets the first occupied host
- **THEN** construction fails
- **AND** destroying the first instance allows that host to be reused without disturbing the second host

### Requirement: Committed events

The `on` method SHALL return an idempotent unsubscribe function. For the following events, the keyboard SHALL emit only on actual changes, synchronously after commit in `rangeChanged`, `orientationChanged`, `skinChanged`, `pressedKeysChanged`, `resized` order as applicable. Range, selection and viewport objects are frozen. An unavailable viewport is `null`.

#### Scenario: Combined patch

- **GIVEN** a mounted default keyboard
- **WHEN** a patch changes range, orientation and skin
- **THEN** listeners see committed values in that order, followed by `resized` only if effective dimensions change
- **AND** repeating the patch or rejecting an invalid one emits nothing

#### Scenario: Off-range notification

- **GIVEN** the visible range ends at C5
- **WHEN** the caller adds a previously unpressed C6
- **THEN** `pressedKeysChanged` includes 84 in its ascending MIDI snapshot

### Requirement: Dispatch isolation

Each event SHALL use a listener snapshot in subscription order, permit reads and subscription changes, and reject reentrant mutations and destruction. Callback failures SHALL be reported via `onCallbackError` or the host console without interrupting delivery or cleanup.

#### Scenario: Listener changes

- **GIVEN** two listeners are subscribed
- **WHEN** the first removes the second and attempts to destroy the keyboard during delivery
- **THEN** the destruction attempt throws and the second still receives this event but misses the next one

### Requirement: Extension lifetime

The `use` method SHALL call setup synchronously with the public instance, accept a cleanup function or `undefined` and return an idempotent removal handle. Setup errors propagate and invalid return values throw `TypeError`. Destroy SHALL run remaining cleanups in reverse installation order and deliver `destroyed` once to listeners present at teardown start.

#### Scenario: Independent installations

- **GIVEN** extensions A, B and C installed in order with cleanup functions
- **WHEN** B is removed twice and the keyboard is destroyed twice
- **THEN** cleanup runs once each in order B, C, A before the single `destroyed` notification
