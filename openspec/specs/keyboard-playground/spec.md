# Keyboard playground

## Purpose

Let developers explore the library in the package demo, inspect usage examples and save diagrams. Controls belong to the demo application.

## Requirements

### Requirement: Preview selection

The playground SHALL accept comma or whitespace separated note names and decimal MIDI numbers and apply them to the preview and visible comparison keyboards. Invalid note input SHALL report an error before changing the selection.

#### Scenario: Mixed input

- **GIVEN** the Minimal preview is active
- **WHEN** the user enters C4, 64 67
- **THEN** the keyboards show the visible members of MIDI 60, 64 and 67
- **AND** an invalid note entry leaves the previous selection in place

### Requirement: Ivory controls

The playground SHALL restrict Ivory previews to supported layouts and use [point queries](../keyboard-layout/spec.md) to toggle the selected notes.

#### Scenario: Select an artwork key

- **GIVEN** an Ivory preview is ready
- **WHEN** the user clicks an unselected key
- **THEN** its MIDI number joins the selection and a second click removes it

### Requirement: Examples and downloads

The playground SHALL provide mounted and static usage examples and export the selected diagram as settled SVG using the appropriate rendering API.

#### Scenario: Annotated export

- **GIVEN** example annotations and an Ivory skin are selected
- **WHEN** the user requests the static example and downloads the preview
- **THEN** the example uses `renderToSVGAsync` and the SVG contains the artwork and visible annotations
